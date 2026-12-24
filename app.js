import * as THREE from 'three';
import {peindre,peindreCoffret,peindreFourreau,teinte,FONT_LOADS,W as LARG,H as HAUT,DOS,TR} from './decors.js';

const $=i=>document.getElementById(i), calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
const JEU=.5, PAS=206, PLANCHE=10, PROF=145, FOV=26, TAN=Math.tan(FOV*Math.PI/360);
const lire=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}}, garder=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};

/* ---------- animations ---------- */
const anims=new Set();let aDessiner=true;
const doux=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, sortie=t=>1-Math.pow(1-t,3), borne=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const animer=(ms,f,{retard=0,courbe=doux}={})=>new Promise(ok=>{const a={t0:performance.now()+retard,ms:calme?1:ms,f,courbe,ok};anims.add(a)});
const annuler=a=>anims.forEach(x=>x.nom===a&&anims.delete(x));

/* ---------- scène ---------- */
const toile=$('scene'), rendu=new THREE.WebGLRenderer({canvas:toile,antialias:true,powerPreference:'high-performance'});
rendu.toneMapping=THREE.NeutralToneMapping;rendu.toneMappingExposure=1;
const scene=new THREE.Scene();scene.background=new THREE.Color('#150508');
const cam=new THREE.PerspectiveCamera(FOV,1,20,6000);
const ANI=Math.min(8,rendu.capabilities.getMaxAnisotropy());
const amb=new THREE.HemisphereLight('#ffe9dc','#7a2430',.62);scene.add(amb);

// Bandeau lumineux de chaque étage : lumière linéaire calculée dans le matériau
const L={uHaut:{value:0},uPas:{value:PAS},uRangs:{value:4},uZ:{value:104},uForce:{value:1},uOn:{value:new Float32Array(8)},uPool:{value:150}};
function eclairer(m){m.onBeforeCompile=s=>{Object.assign(s.uniforms,L);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMonde;').replace('#include <project_vertex>','#include <project_vertex>\nvMonde=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMonde;uniform float uHaut,uPas,uRangs,uZ,uForce,uPool;uniform float uOn[8];')
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
  {float r=clamp(floor((uHaut-vMonde.y)/uPas),0.,uRangs-1.);float al=vMonde.y>uHaut?uOn[0]*.0+.35*uOn[0]:uOn[int(r)];
   vec2 d=vec2(uHaut-r*uPas+6.,uZ)-vMonde.yz;float l=length(d);vec2 dn=d/l;vec3 nM=inverseTransformDirection(normal,viewMatrix);
   float c=max(dot(nM.yz,dn),0.)+.3*max(-nM.y,0.);float pool=.86+.3*cos(vMonde.x*6.2832/uPool);
   float fond=mix(1.,.42,smoothstep(-10.,-130.,vMonde.z));
   float e=al*uForce*pool*fond*(c*600./l+.75);
   reflectedLight.directDiffuse+=e*vec3(1.,.90,.78)*BRDF_Lambert(material.diffuseColor);
   vec3 V=normalize(cameraPosition-vMonde);vec3 R=reflect(-V,nM);float sp=pow(max(dot(normalize(R.yz),dn),0.),mix(70.,6.,material.roughness));
   reflectedLight.directSpecular+=al*uForce*pool*fond*sp*2.6*(1.-material.roughness)*vec3(1.,.93,.84)*material.specularColor;}`)};return m}
const std=o=>eclairer(new THREE.MeshStandardMaterial(o));

const meuble=new THREE.Group();scene.add(meuble);
const mLaque=std({color:'#4a0f1a',roughness:.38,metalness:0}), mMontant=std({color:'#1a050a',roughness:1}), mLed=new THREE.MeshBasicMaterial({color:'#ffe2bd',toneMapped:false});
const LED=new THREE.Color('#ffe2bd');
const rideau=(()=>{const c=document.createElement('canvas');c.width=512;c.height=8;const g=c.getContext('2d');for(let x=0;x<512;x++){const t=x/512*6.2832,v=.55+.3*Math.sin(t*5+Math.sin(t*2)*1.1)+.13*Math.sin(t*11+1);g.fillStyle=`rgb(${70+v*150|0},${8+v*22|0},${20+v*28|0})`;g.fillRect(x,0,1,8)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;return t})();
const mOmbre=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.filter='blur(12px)';g.fillStyle='#000';g.fillRect(26,26,76,76);const t=new THREE.CanvasTexture(c);return new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.7,depthWrite:false})})();
const mRideau=std({map:rideau,roughness:.95});

/* ---------- géométrie d'un boîtier fermé (tranche vers -x, face vers +z) ---------- */
const geoFerme=(()=>{const r=2.6,X=DOS/2,Z=TR/2,P=[];const arc=(cx,cz,a0,a1,n)=>{for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;P.push([cx+r*Math.cos(a),cz+r*Math.sin(a),Math.cos(a),Math.sin(a)])}};
  // profil vu de dessus, dans l'ordre : dos-gauche → tranche → face → côté libre
  const q=Math.PI/2;arc(-X+r,-Z+r,3*q,2*q,5);arc(-X+r,Z-r,2*q,q,5);const nT=P.length;arc(X-1.5,Z-r,q,0,3);arc(X-1.5,-Z+r,0,-q,3);
  const pos=[],nor=[],uv=[],idx=[],g=new THREE.BufferGeometry();
  const bande=(a,b,fu)=>{const d=idx.length;const i0=pos.length/3;for(let i=a;i<=b;i++){const p=P[i%P.length];for(const y of[0,HAUT]){pos.push(p[0],y,p[1]);nor.push(p[2],0,p[3]);uv.push(fu(p),y/HAUT)}}
    for(let i=0;i<b-a;i++){const k=i0+i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}return[d,idx.length-d]};
  const gr=[bande(0,nT-1,p=>(p[1]+Z)/TR),bande(nT-1,nT,p=>(p[0]+X)/DOS),bande(nT,P.length,p=>.5)];
  // la bande "face" et le dos ont besoin de normales franches
  const n2=gr[0][1]; // dessus et dessous
  const d0=idx.length;for(const[y,s]of[[HAUT,1],[0,-1]]){const c=pos.length/3;pos.push(0,y,0);nor.push(0,s,0);uv.push(.5,.5);P.forEach(p=>{pos.push(p[0],y,p[1]);nor.push(0,s,0);uv.push(.5,.5)});for(let i=0;i<P.length;i++){const a=c+1+i,b=c+1+(i+1)%P.length;s>0?idx.push(c,a,b):idx.push(c,b,a)}}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
  gr.forEach(([a,n],i)=>g.addGroup(a,n,i));g.addGroup(d0,idx.length-d0,2);return g})();

/* ---------- textures : jaquette dessinée ou vraie photo ---------- */
const charge=new THREE.TextureLoader();
function texture(src){const t=src instanceof HTMLCanvasElement?new THREE.CanvasTexture(src):src;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANI;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t}
const photo=async u=>texture(await charge.loadAsync(u));
const texTranche=b=>b.tranche?photo(b.fourreauTranche||b.tranche):texture(peindre(b,'ext',[DOS,TR],4.2));
const aFourreau=b=>!!(b.fourreau||b.demo?.fourreau);
const texFourreau=(b,k)=>b.fourreau?photo(b.fourreau):texture(peindreFourreau(b,k));
const texFace=b=>aFourreau(b)?texFourreau(b,3.2):b.face?photo(b.face):texture(peindre(b,'ext',[DOS+TR,DOS],3.2));
// vue dépliée d'un vrai steelbook, assemblée avec les photos déjà reçues ; un aplat avec le titre tient la place des autres
const image=u=>new THREE.ImageLoader().loadAsync(u);
async function assembler(b,v){const k=6.6,c=document.createElement('canvas');c.width=LARG*k;c.height=HAUT*k;const g=c.getContext('2d');g.scale(k,k);g.fillStyle='#'+new THREE.Color(teinte(b)).multiplyScalar(.42).getHexString();g.fillRect(0,0,LARG,HAUT);
  const zones=v=='ext'?[['dos',0,DOS,'Dos'],['tranche',DOS,TR,''],['face',DOS+TR,DOS,'Face']]:[['intg',0,DOS,''],['intd',DOS+TR,DOS,'Intérieur']];g.textAlign='center';g.fillStyle='#fbeedd';
  for(const[z,x,l,nom]of zones){if(b[z]){g.drawImage(await image(b[z]),x,0,l,HAUT);continue}if(!nom)continue;const m=x+l/2;let s=20;do{g.font=`800 ${s}px "Sofia Sans Extra Condensed"`;s-=.5}while(g.measureText(b.titre).width>l-24);g.fillText(b.titre,m,HAUT/2);g.font='400 6.4px "Sofia Sans"';g.globalAlpha=.75;g.fillText(nom+' : photo à venir',m,HAUT/2+12);g.globalAlpha=1}
  return texture(c)}
const texDisque=q=>photo(q.src);
const texGrand=(b,v)=>b[v]?photo(b[v]):!b.demo?assembler(b,v):texture(peindre(b,v,[0,LARG],Math.min(6.6,rendu.capabilities.maxTextureSize/LARG)));

/* ---------- boîtier articulé, pour la vue de près ---------- */
const heros=(()=>{
  const env=(()=>{const s=new THREE.Scene();s.background=new THREE.Color('#2a1216');const p=(w,h,x,y,z,i,c='#fff')=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
    p(1.6,9,-7,3,7,5,'#fff3e4');p(1,9,8,1,4,7,'#ffe8d2');p(.7,9,-9,0,1.5,3,'#ffe8d2');p(9,2.4,0,8,3,6);p(2,8,-3,0,-8,4,'#ffd0b8');p(2,8,5,0,-7,4);
    const g=new THREE.PMREMGenerator(rendu),t=g.fromScene(s,.03).texture;g.dispose();return t})();
  const mk=o=>new THREE.MeshPhysicalMaterial({roughness:.4,metalness:.16,clearcoat:.8,clearcoatRoughness:.16,envMap:env,envMapIntensity:.8,...o});
  const mE=mk({}),mS=mk({clearcoat:.12,envMapIntensity:.3,roughness:.55,metalness:.05}),mI=mk({clearcoat:.9,clearcoatRoughness:.12}),mC=mk({color:'#8b8f96',metalness:.95,roughness:.32,envMapIntensity:1});
  const E=6.6,r=4.5,by=HAUT/2;
  const forme=(x0,x1,libre)=>{const s=new THREE.Shape(),l=Math.min(x0,x1),d=Math.max(x0,x1),a=libre<0?r:.4,b=libre>0?r:.4;s.moveTo(l+a,-by);s.lineTo(d-b,-by);s.quadraticCurveTo(d,-by,d,-by+b);s.lineTo(d,by-b);s.quadraticCurveTo(d,by,d-b,by);s.lineTo(l+a,by);s.quadraticCurveTo(l,by,l,by-a);s.lineTo(l,-by+a);s.quadraticCurveTo(l,-by,l+a,-by);return s};
  const peau=(x0,x1,libre,fu,z,envers,m)=>{const g=new THREE.ShapeGeometry(forme(x0,x1,libre),8),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,fu(p.getX(i))/LARG,(p.getY(i)+by)/HAUT);
    if(envers){const ix=g.index.array;for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setZ(i,-1)}const k=new THREE.Mesh(g,m);k.position.z=z;return k};
  const coque=(x0,x1,libre)=>{const g=new THREE.ExtrudeGeometry(forme(x0+(x0<x1?.5:-.5),x1+(x0<x1?-.5:.5),libre),{depth:E-1,bevelEnabled:true,bevelSize:.5,bevelThickness:.5,bevelSegments:2,curveSegments:8});g.translate(0,0,.5);return new THREE.Mesh(g,mC)};
  const X=DOS/2,Z=TR/2,racine=new THREE.Group(),lacet=new THREE.Group(),corps=new THREE.Group(),pS=new THREE.Group(),pF=new THREE.Group();
  racine.add(lacet);lacet.add(corps);
  const dos=coque(-X,X,1);dos.position.z=-Z;corps.add(dos,peau(-X,X,1,x=>X-x,-Z-.12,true,mE),peau(-X,X,1,x=>DOS+TR+X+x,-Z+E+.12,false,mI));
  pS.position.set(-X,0,-Z);corps.add(pS);
  const t=new THREE.Mesh(new THREE.BoxGeometry(TR,HAUT,.7),mC);t.position.set(-TR/2,0,.36);pS.add(t,peau(0,-TR,0,x=>DOS-x,-.12,true,mS),peau(0,-TR,0,x=>DOS+TR+x,.85,false,mI));
  pF.position.x=-TR;pS.add(pF);pF.add(coque(0,-DOS,-1),peau(0,-DOS,-1,x=>DOS+TR-x,-.12,true,mE),peau(0,-DOS,-1,x=>DOS+x,E+.12,false,mI));
  const gD=new THREE.RingGeometry(11.2,59.6,96,1),gL=new THREE.RingGeometry(59.5,60.3,96,1),gM=new THREE.RingGeometry(10.9,11.3,64,1),mL=mk({color:'#3b3a40',metalness:.7,roughness:.3}),disques=[0,1,2,3].map(()=>{const m=mk({clearcoat:1,clearcoatRoughness:.08,metalness:.1,roughness:.3,envMapIntensity:.7}),k=new THREE.Mesh(gD,m);k.add(new THREE.Mesh(gL,mL),new THREE.Mesh(gM,mL));k.visible=false;return{m,k,c:'d',la:false,x:0,y:0,z:0}});let sd=0,nd=0;
  // le disque du dessus part en premier et revient en dernier
  const poserDisques=v=>{sd=v;disques.forEach((d,i)=>{const n=nd-1-i,t=borne(v*(1+.25*(nd-1))-n*.25),u=t*t*(2-t),s=d.c=='g'?-1:1;d.k.visible=d.la&&t<1;d.k.position.set(d.x+s*26*u,d.y+HAUT*2.1*u,d.z+(70-i*4)*sortie(borne(t*2.2)));d.k.rotation.set(-.5*Math.sin(Math.PI*Math.min(1,t*1.4)),0,-s*2.4*u)})};
  const etui=new THREE.Group(),mF=mk({clearcoat:.35,metalness:0,envMapIntensity:.5}),mB=mk({clearcoat:.2,metalness:0,roughness:.6,envMapIntensity:.4,side:THREE.DoubleSide}),mT=mk({clearcoat:.12,envMapIntensity:.3,roughness:.55,metalness:0}),mD=mk({clearcoat:.35,metalness:0,envMapIntensity:.5}),j=1.3,P=(w,m,x,z,ry)=>{const k=new THREE.Mesh(new THREE.PlaneGeometry(w,HAUT+.4),m);k.position.set(x,0,z);k.rotation.y=ry;etui.add(k);return k};
  P(DOS+2*j,mF,0,Z+j,0);P(DOS+2*j,mB,0,Z+j-.25,0);P(DOS+2*j,mB,0,-Z-j+.25,0);P(DOS+2*j,mD,0,-Z-j,Math.PI);P(TR+2*j,mB,X+j,0,Math.PI/2);P(TR+2*j,mB,-X-j+.25,0,-Math.PI/2);
  P(TR+2*j,mT,-X-j,0,-Math.PI/2);etui.visible=false;lacet.add(etui);let fo=1;
  racine.visible=false;scene.add(racine);
  const cle=new THREE.DirectionalLight('#fff4e8',0);cle.position.set(-300,500,900);scene.add(cle);
  let o=0;return{racine,lacet,mE,mI,mS,mF,mB,mT,mD,get etui(){return fo},disques,get sansDisques(){return sd},poserDisques,garnir(b,tx){const l=b.disques||[],pile={g:0,d:0};nd=l.length;disques.forEach((d,i)=>{const o=l[i];d.la=!!o;d.m.map?.dispose();d.m.map=o?tx[i]:null;d.m.needsUpdate=true;if(!o){d.k.visible=false;return}
    d.c=o.cote;(o.cote=='g'?pF:corps).add(d.k);d.x=o.cote=='g'?o.x-DOS:o.x-DOS-TR-X;d.y=HAUT/2-o.y;d.z=(o.cote=='g'?E:-Z+E)+.28+.22*pile[o.cote]++});poserDisques(0)},glisser(v){fo=v;etui.visible=v<1;etui.position.y=HAUT*2.3*v},cle,get ouvert(){return o},ouvrir(v){o=v;const q=Math.PI/2,f=doux(borne(v/.82)),s=doux(borne((v-.22)/.78));pF.rotation.y=q*(1-f*.965);pS.rotation.y=q*(1-s*.985);corps.position.set((X+TR/2)*doux(v),0,3.5*v)}}})();
heros.ouvrir(0);
const voile=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.MeshBasicMaterial({color:'#12040a',transparent:true,opacity:0,depthWrite:false}));voile.position.z=46;voile.visible=false;scene.add(voile);

/* ---------- collection et rangement ---------- */
let livres=[],ordre=[],plan=null,tri=lire('biblio-tri','titre'),sorti=null,vise=-1,occupe=false;
const hsl={};const col=new THREE.Color();
const cleCouleur=b=>{col.set(teinte(b)).getHSL(hsl);return hsl.s<.3?10+hsl.l:(hsl.h+.03)%1};
const TRIS={titre:(a,b)=>a.titre.replace(/^((les?|la|une?|the)\s+|l['’])/i,'').localeCompare(b.titre.replace(/^((les?|la|une?|the)\s+|l['’])/i,''),'fr',{numeric:true}),annee:(a,b)=>a.annee-b.annee||TRIS.titre(a,b),couleur:(a,b)=>cleCouleur(a)-cleCouleur(b)||a.annee-b.annee};

const LC=DOS+5, HC=HAUT+6, estCoffret=b=>!!b.contenu, surTranche=b=>estCoffret(b)||!(b.demo||b.face||b.fourreau), epais=c=>c.largeur||c.contenu.length*14.4+5, long=c=>c.l||LC, haute=c=>c.h||HC, larg=b=>(estCoffret(b)?epais(b):TR)+JEU, FW=DOS+15;
function planifier(){
  const w=innerWidth,h=innerHeight,ht=$('tete').offsetHeight+10,hb=$('barre').offsetHeight+12,ah=Math.max(200,h-ht-hb),n=livres.length,e=TR+JEU,tot=livres.reduce((a,b)=>a+larg(b),0),simples=livres.filter(b=>!surTranche(b)).length;
  let r,s,lw,F;for(r=2;r<=8;r++){s=(r*PAS+4)/ah;lw=w*s-2*14;const libre=r*(lw-24)-tot;F=Math.floor(libre/(FW-e));if(libre>=0&&F>=(simples>=2*r?r+(w<600?1:0):0))break}r=Math.min(r,8);
  F=Math.max(0,Math.min(F,simples,r*Math.max(1,Math.floor(lw/290)+(w<600?1:0))));
  const cy=(h/2-(ht+ah/2))*s;return{w,h,s,r,lw,F,tot,haut:cy+(r*PAS)/2-2,places:[],camZ:h*s/2/TAN}}
// range les boîtiers dans l'ordre choisi, étage par étage ; les coffrets montrent toujours leur tranche
function placer(){let F=plan.F;while(!disposer(F)&&F>0)F--}
function disposer(F){
  const{r,lw,haut}=plan,n=ordre.length,motif=[.62,.2,.42,.74,.3,.55,.12,.8],places=[],el=ordre.filter(b=>!surTranche(b)),V=new Set();F=Math.min(F,el.length);
  for(let q=0;q<F;q++){let j=Math.round((q+motif[q%8])/F*(el.length-1));while(V.has(el[j]))j=(j+1)%el.length;V.add(el[j])}
  const wd=b=>V.has(b)?FW:larg(b);let k=0,reste=ordre.reduce((a,b)=>a+wd(b),0),tient=true;
  for(let i=0;i<r;i++){const T=reste/(r-i),R=[];let l=0;while(k<n&&(i==r-1||(l+wd(ordre[k])/2<=T&&l+wd(ordre[k])<=lw-8))){l+=wd(ordre[k]);R.push(ordre[k++])}reste-=l;if(l>lw-6)tient=false;
    const nf=R.filter(b=>V.has(b)).length,utile=R.reduce((a,b)=>a+(V.has(b)?DOS:larg(b)),0),g=Math.min(16,Math.max(0,lw-utile)/(2*nf||1));let x=-(utile+g*2*nf)/2;const y=haut-(i+1)*PAS+PLANCHE;
    R.forEach(b=>{const face=V.has(b),L0=face?DOS:larg(b);if(face)x+=g;places.push({r:i,face,x:x+L0/2,y,l:face?DOS+2*g:L0});x+=L0+(face?g:0)})}
  plan.places=places;return tient}

function batirMeuble(){const{r,lw,haut,h,s}=plan;meuble.traverse(o=>o.geometry?.dispose());meuble.clear();const G=(g,m,x,y,z)=>{const k=new THREE.Mesh(g,m);k.position.set(x,y,z);meuble.add(k);return k},B=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
  const tl=lw+400,bas=haut-r*PAS,H=h*s;
  const g=new THREE.PlaneGeometry(tl,r*PAS);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*tl/330);G(g,mRideau,0,haut-r*PAS/2,-PROF);
  for(let i=1;i<=r;i++)G(B(tl,PLANCHE,PROF+24),mLaque,0,haut-i*PAS+PLANCHE/2,-PROF/2+12);
  for(let i=0;i<r;i++){const k=G(B(lw-20,2.2,5),mLed,0,haut-i*PAS-1.6,17);k.userData.r=i}
  G(B(tl,H,PROF+24),mLaque,0,haut+H/2,-PROF/2+12);G(B(tl,H,PROF+24),mLaque,0,bas-H/2,-PROF/2+12);
  for(const c of[-1,1])G(B(200,r*PAS+20,PROF+26),mMontant,c*(lw/2+100+2),haut-r*PAS/2,-PROF/2+13);
  L.uHaut.value=haut;L.uRangs.value=r;L.uPool.value=lw/Math.max(2,Math.round(lw/210))}

const ombres=new THREE.Group(),gO=new THREE.PlaneGeometry(1,1);scene.add(ombres);
function ombrer(){ombres.clear();plan.places.forEach(p=>{if(!p.face)return;const a=new THREE.Mesh(gO,mOmbre),b=new THREE.Mesh(gO,mOmbre);a.scale.set(DOS+70,HAUT+60,1);a.position.set(p.x+10,p.y+HAUT/2-14,-52);b.scale.set(DOS+36,70,1);b.rotation.x=-Math.PI/2;b.position.set(p.x,p.y+.4,-22);ombres.add(a,b)});aDessiner=true}
const etatPlace=(p,b)=>estCoffret(b)?{x:p.x,y:p.y,z:-long(b)/2,ry:Math.PI/2,rx:0}:p.face?{x:p.x,y:p.y,z:-24,ry:0,rx:-.07}:{x:p.x,y:p.y,z:-DOS/2,ry:Math.PI/2,rx:0};
function poser(b){const e=b.e;b.m.position.set(e.x,e.y,e.z+b.pop*(b.p.face?16:30));b.m.rotation.set(e.rx,e.ry,0)}
async function habiller(b){if(estCoffret(b))return;const M=b.mats;if(b.p.face&&!M.f){M.f=std({map:await texFace(b),roughness:.4,metalness:.05});aDessiner=true}b.m.material=[b.p.face&&!b.dans?M.c:M.t,M.f||M.c,M.c]}
function ranger(anime){ordre=[...livres].sort(TRIS[tri]);placer();if(anime&&!calme){ombres.clear();const p=plan;animer(1200,()=>{}).then(()=>p===plan&&ombrer())}else ombrer();document.querySelectorAll('#tri button').forEach(k=>k.setAttribute('aria-pressed',k.dataset.v==tri));
  ordre.forEach((b,i)=>{b.p=plan.places[i];const c=etatPlace(b.p,b);habiller(b);if(!anime||!b.e||calme){b.e=c;poser(b);return}
    const a={...b.e},d=Math.abs(a.ry-c.ry)>.1||Math.hypot(a.x-c.x,a.y-c.y)>1?1:0;if(!d)return;const jeton=b.jeton=(b.jeton||0)+1,z=60+(i%5)*26;
    animer(820,t=>{if(b.jeton!=jeton)return;const k=doux(borne((t-.16)/.68)),m=Math.sin(Math.PI*t);for(const q in c)b.e[q]=a[q]+(c[q]-a[q])*k;b.e.z+=m*z*1.6;poser(b);if(t==1){b.e={...c};poser(b)}},{retard:i*7,courbe:t=>t})});aDessiner=true}

function cadrer(){const p=planifier();plan=p;rendu.setPixelRatio(Math.min(devicePixelRatio,2.5));rendu.setSize(p.w,p.h,false);cam.aspect=p.w/p.h;cam.position.set(0,0,p.camZ);cam.updateProjectionMatrix();batirMeuble();ranger(false);if(coffret)installerEtal();if(sorti)placerHeros();aDessiner=true}

/* ---------- viser et sortir ---------- */
const plusProche=(px,py)=>{const x=(px-plan.w/2)*plan.s,y=(plan.h/2-py)*plan.s,r=Math.floor((plan.haut-y)/PAS);if(r<0||r>=plan.r)return-1;let m=-1,d=40;plan.places.forEach((p,i)=>{if(p.r!=r)return;const k=Math.max(0,Math.abs(x-p.x)-p.l/2);if(k<d){d=k;m=i}});return m};
function viser(i){if(i===vise)return;const a=ordre[vise];vise=i;if(a)lever(a,0);const b=ordre[i],bu=$('bulle');if(!b){bu.hidden=true;return}lever(b,1);
  bu.textContent=b.titre;const s=document.createElement('small');s.textContent=b.annees||b.annee;bu.append(s);bu.hidden=false;const X=plan.w/2+b.p.x/plan.s,Y=plan.h/2-(b.p.y+HAUT+14)/plan.s,l=bu.offsetWidth;bu.style.transform=`translate(${Math.round(borne(X-l/2,10,plan.w-l-10))}px,${Math.round(Math.max(6,Y-bu.offsetHeight))}px)`}
function lever(b,v){const a=b.pop,j=b.jp=(b.jp||0)+1;animer(170,t=>{if(b.jp!=j)return;b.pop=a+(v-a)*t;poser(b)},{courbe:sortie})}

let cote='face',yaw=0,tang=0,cibleY=0,vit=0,jV=0;
const REPOS=.24, ANGLE={four:REPOS,face:REPOS,dos:Math.PI-REPOS,int:0,ext:Math.PI}, OUV={four:0,face:0,dos:0,int:1,ext:1};
function cadreHeros(o){const h=innerHeight,w=innerWidth,ht=$('cartel').offsetHeight+14,hb=$('vues').offsetHeight+20,ah=Math.max(160,h-ht-hb);const l=DOS+(LARG-DOS)*o,mm=Math.max((HAUT+6)/ah,l/(w*(w<600?(o?.94:.8):.8)),h<520?0:HAUT/560),D=mm*h/2/TAN,q=Math.min(1,(plan.camZ-230)/D);return{z:plan.camZ-D*q,y:(h/2-(ht+ah/2))*mm*q,s:q}}
function placerHeros(){const a=cadreHeros(0),b=cadreHeros(1),o=doux(heros.ouvert);heros.racine.position.set(heros.dx||0,a.y+(b.y-a.y)*o,a.z+(b.z-a.z)*o);heros.racine.scale.setScalar(a.s+(b.s-a.s)*o);heros.lacet.rotation.set(tang,yaw,0,'XYZ');aDessiner=true}
function marquer(){majDisques();$('b-jcard').hidden=!sorti?.sansJcard||cote!='four';document.querySelectorAll('#cotes button').forEach(k=>k.setAttribute('aria-pressed',k.dataset.v==cote))}
let jF=0,jD=0;
function majDisques(){const b=$('disques'),n=sorti?.disques?.length||0;b.hidden=!n||cote!='int';b.textContent=(heros.sansDisques>.5?'Remettre ':'Retirer ')+(n>1?'les disques':'le disque')}
function disques(v){const j=++jD,a=heros.sansDisques;return animer(v?1000:900,t=>{if(j!=jD)return;heros.poserDisques(a+(v-a)*t);aDessiner=true},{courbe:v?t=>t:sortie}).then(majDisques)}
function etui(v){const j=++jF,a=heros.etui;return a==v?Promise.resolve():animer(v?620:520,t=>{if(j!=jF)return;heros.glisser(a+(v-a)*t);aDessiner=true},{courbe:v?t=>t*t*(1.6-.6*t):sortie})}
const premier=b=>aFourreau(b)?'four':'face';
async function montrer(v){cote=v;marquer();const j=++jV;if(v!='four'&&aFourreau(sorti)&&heros.etui<1){await etui(1);if(j!=jV)return}await tourner(v);if(v=='four'&&j+1==jV)await etui(0)}
function tourner(v){const j=++jV,y0=yaw,t0=tang,o0=heros.ouvert,tours=Math.round((y0-ANGLE[v])/(2*Math.PI))*2*Math.PI,y1=ANGLE[v]+tours,o1=OUV[v];
  return animer(o0==o1?620:900,t=>{if(j!=jV)return;yaw=y0+(y1-y0)*doux(t);tang=t0*(1-t);heros.ouvrir(o0+(o1-o0)*t);placerHeros()},{courbe:t=>t})}
const ICONE={x:'m6 6 12 12M18 6 6 18',retour:'M9.5 5 4 10.5 9.5 16M4.5 10.5H15a4.5 4.5 0 0 1 0 9h-3'};
const bouton=(t,f)=>{const k=document.createElement('button');k.type='button';k.textContent=t;k.onclick=f;return k};
let objs=[],iObj=0,verso=false,incl={x:0,y:0},tObj=null;
let sansJ=false;
let pile=[],grille=false;
const sansAnim=matchMedia('(prefers-reduced-motion:reduce)').matches;
const anime=(el,cles,opt)=>sansAnim?null:el.animate(cles,{duration:520,easing:'cubic-bezier(.22,.8,.24,1)',fill:'backwards',...opt});
function ouvrirPli(){const o=objs[iObj];if(!o.dedans||grille)return;pile.push({objs,iObj,verso:true});objs=o.dedans=='coffret'?sorti.dans.objets:o.dedans=='reste'?objs.filter(x=>x!==o&&!x.titre.startsWith('Certificat')):o.dedans;montrerGrille(true)}
function voirObjets(c,i=0,depuis){pile=[];objs=c.objets;iObj=i;montrerObjet();$('objets').showModal();anime($('objets'),[{opacity:0},{opacity:1}],{duration:260});
  // l'objet quitte l'endroit touché et grandit jusqu'au centre
  const d=depuis?{translate:`${depuis.x-innerWidth/2}px ${depuis.y-innerHeight/2}px`,scale:.38}:{translate:'0 30vh',scale:.6};anime($('o-carte'),[{...d,opacity:.4},{translate:'0 0',scale:1,opacity:1}],{duration:620})}
function aide(t){$('o-aide').hidden=!t;$('o-aide').textContent=t||''}
function habit(){const o=objs[iObj];aide(verso&&o.dedans?'Touche l’enveloppe pour l’ouvrir':o.dos?'Glisse le doigt pour la retourner':o.alt?'Glisse le doigt pour incliner la carte':'')}
function montrerObjet(dos=false){const o=objs[iObj],im=$('o-img'),alt=$('o-alt');grille=false;verso=dos;incl={x:0,y:0};$('o-grille').hidden=true;$('o-carte').hidden=false;$('o-prec').hidden=$('o-suiv').hidden=false;im.src=dos?o.dos:o.img;alt.hidden=!o.alt||dos;if(o.alt)alt.src=o.alt;$('o-nom').textContent=o.titre;$('o-rang').textContent=`${iObj+1} sur ${objs.length}`;habit();pencher();
  $('o-carte').classList.toggle('petit',/^Le (badge|jeton)(?! dans)/.test(o.titre));anime($('o-carte'),[{scale:.82,opacity:0},{scale:1,opacity:1}],{duration:320})}
// le contenu d'une enveloppe : les objets en sortent un par un
function montrerGrille(sortie){const g=$('o-grille'),k=$('o-carte');grille=true;g.hidden=false;$('o-prec').hidden=$('o-suiv').hidden=true;$('o-nom').textContent='Dans l’enveloppe';$('o-rang').textContent=`${objs.length} objets`;aide('Touche un objet pour le voir');
  g.style.gridTemplateColumns=`repeat(${objs.length>4?3:2},minmax(0,1fr))`;
  g.replaceChildren(...objs.map((o,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',o.titre);const m=document.createElement('img');m.src=o.img;m.alt='';m.draggable=false;b.append(m);b.onclick=()=>{pile.push({grille:true,objs});iObj=i;montrerObjet()};return b}));
  if(!sortie){k.hidden=true;anime(g,[{opacity:0},{opacity:1}],{duration:240});return}
  const env=anime(k,[{translate:'0 0',opacity:1},{translate:'0 34vh',opacity:.9,offset:.25},{translate:'0 34vh',opacity:.9,offset:.85},{translate:'0 60vh',opacity:0}],{duration:600+objs.length*140,fill:'forwards'});
  const fin=()=>{env?.cancel();if(grille)k.hidden=true};if(env)env.onfinish=fin;else fin();
  const t=$('o-table').getBoundingClientRect(),cx=t.left+t.width/2,cy=t.top+t.height*.86;
  [...g.children].forEach((b,i)=>{const r=b.getBoundingClientRect(),dx=cx-r.left-r.width/2,dy=cy-r.top-r.height/2,tour=(i%2?1:-1)*(8+i%3*5);
    anime(b,[{translate:`${dx}px ${dy}px`,scale:.25,rotate:`${tour}deg`,opacity:0},{opacity:1,offset:.25},{translate:`${dx*.35}px ${dy*.35-70}px`,scale:1.15,rotate:`${-tour/2}deg`,offset:.6},{translate:'0 0',scale:1,rotate:'0deg',opacity:1}],{delay:350+i*140,duration:620})})}
function pencher(){$('o-carte').style.transform=`rotateX(${-incl.y}deg) rotateY(${incl.x}deg)`;$('o-alt').style.opacity=borne((Math.abs(incl.x)-4)/14)}
// retourner du bout du doigt : la carte suit le geste, puis se pose sur une face
let angle=0,jR=0;
function tourne(a){angle=a;const o=objs[iObj],passe=Math.abs(a)>90,dos=passe?!verso:verso,src=dos?o.dos:o.img,im=$('o-img');if(im.getAttribute('src')!==src)im.src=src;$('o-alt').hidden=!o.alt||dos;$('o-carte').style.transform=`rotateY(${passe?a-Math.sign(a)*180:a}deg)`}
function poserFace(but){const j=++jR,a0=angle,t0=performance.now(),duree=sansAnim?0:320;const pas=t=>{if(j!=jR)return;const u=duree?Math.min(1,(t-t0)/duree):1;tourne(a0+(but-a0)*(1-(1-u)**3));if(u<1)return requestAnimationFrame(pas);if(but)verso=!verso;angle=0;$('o-carte').style.transform='';habit()};requestAnimationFrame(pas)}
function legende(b){const c=estCoffret(b);$('f-titre').textContent=b.titre;$('f-infos').textContent=c?`Coffret de ${b.contenu.length} steelbooks`:[b.annees||b.annee,b.format=='4K'?'4K Ultra HD':b.format,b.edition].filter(Boolean).join(', ');
  if(c)$('disques').hidden=true;$('b-objets').hidden=c||!b.objets;if(!c&&b.objets)$('b-objets').textContent=`Objets (${b.objets.length})`;sansJ=false;$('b-jcard').hidden=c||!b.sansJcard;$('b-jcard').textContent='Retirer la J-card';$('cotes').hidden=c;$('v-four').hidden=c||!aFourreau(b);$('contenu').hidden=!c;$('fermer').setAttribute('aria-label',b.dans?'Remettre dans le coffret':"Ranger sur l'étagère");$('fermer').querySelector('path').setAttribute('d',b.dans?ICONE.retour:ICONE.x);
  if(c)$('contenu').replaceChildren(...(b.objets?[bouton(`Objets (${b.objets.length})`,()=>voirObjets(b))]:[]),bouton('Retourner la boîte',retourner),...b.contenu.map(k=>{const t=document.createElement('button');t.type='button';t.textContent=k.court||k.titre;t.onclick=()=>choisir(k);return t}))}
async function vetir(b){const[e,i,...q]=await Promise.all([texGrand(b,'ext'),texGrand(b,'int'),...(b.disques||[]).map(texDisque)]);jD++;heros.garnir(b,q);majDisques();ANGLE.four=REPOS;if(aFourreau(b)){const[f,t,d]=await Promise.all([texFourreau(b,5.5),texTranche(b),b.fourreauDos?photo(b.fourreauDos):null]);heros.mT.map?.dispose();heros.mT.map=t;heros.mD.map?.dispose();heros.mD.map=d;heros.mD.color.set(d?'#fff':teinte(b)).multiplyScalar(d?1:.45);heros.mT.needsUpdate=heros.mD.needsUpdate=true;heros.mF.map?.dispose();heros.mF.map=f;heros.mF.needsUpdate=true;heros.mB.color.set(teinte(b)).multiplyScalar(.45);heros.glisser(0)}else heros.glisser(1);jF++;heros.mE.map?.dispose();heros.mI.map?.dispose();heros.mE.map=heros.mS.map=e;heros.mI.map=i;heros.mS.needsUpdate=heros.mE.needsUpdate=heros.mI.needsUpdate=true;rendu.initTexture(e);rendu.initTexture(i)}
const POSE=()=>{const b=sorti,e=b.e;return{x:e.x,y:e.y+HAUT/2*(e.s||1),z:e.z+b.pop*(b.p.face?16:30),ry:e.ry,rx:e.rx,s:e.s||1}};

const nuit=t=>{voile.material.opacity=.9*sortie(t);heros.cle.intensity=3*sortie(t);L.uForce.value=1-.45*t;mLed.color.copy(LED).multiplyScalar(1-.93*t)};
const ouvrirFiche=b=>{legende(b);document.body.classList.add('sorti');$('fiche').hidden=false;voile.visible=true};
const fermerFiche=()=>{$('fiche').hidden=true;document.body.classList.remove('sorti')};
async function envol(b,suite){const a=POSE();heros.racine.visible=true;b.m.visible=false;heros.ouvrir(0);heros.dx=0;tang=0;const c=cadreHeros(0);
  await animer(950,t=>{const kz=sortie(borne(t/.75)),k=doux(borne((t-.18)/.82)),p=heros.racine.position;p.set(a.x*(1-k),a.y+(c.y-a.y)*k,a.z+(c.z-a.z)*kz);heros.racine.scale.setScalar(a.s+(c.s-a.s)*k);yaw=a.ry+(REPOS-a.ry)*k;heros.lacet.rotation.set(a.rx*(1-k),yaw,0);suite(t)},{courbe:t=>t})}
async function retour(b,suite){jV++;if(heros.ouvert>0){const o=heros.ouvert;await animer(420,t=>{heros.ouvrir(o*(1-t));placerHeros()},{courbe:t=>t})}
  if(aFourreau(b)&&heros.etui>0)await etui(0);
  const a=heros.racine.position.clone(),s0=heros.racine.scale.x,y0=Math.atan2(Math.sin(yaw),Math.cos(yaw)),x0=tang,c=POSE();
  await animer(720,t=>{const k=doux(borne(t/.8)),kz=doux(borne((t-.12)/.88));heros.racine.position.set(a.x+(c.x-a.x)*k,a.y+(c.y-a.y)*k,a.z+(c.z-a.z)*kz);heros.racine.scale.setScalar(s0+(c.s-s0)*k);heros.lacet.rotation.set(x0+(c.rx-x0)*k,y0+(c.ry-y0)*k,0);suite(t)},{courbe:t=>t});heros.racine.visible=false;b.m.visible=true}

async function sortir(b,puis){if(occupe||sorti)return;if(b.dans)return sortir(b.dans,b);occupe=true;sorti=b;viser(-1);ouvrirFiche(b);
  if(estCoffret(b)){await deballer(b);occupe=false;if(puis)choisir(puis);return}
  cote=premier(b);marquer();await vetir(b);await envol(b,nuit);occupe=false;placerHeros()}
async function rentrer(){if(occupe||!sorti)return;occupe=true;const b=sorti;
  if(b.dans){legende(b.dans);await retour(b,t=>{etalY(1-doux(t))});sorti=b.dans;poserEtal();occupe=false;aDessiner=true;return}
  fermerFiche();if(estCoffret(b))await remballer(b);else await retour(b,t=>nuit(1-t));
  voile.visible=false;sorti=null;occupe=false;aDessiner=true}
async function voisin(d){if(occupe||!sorti)return;const l0=sorti.dans?sorti.dans.contenu:ordre,b=l0[(l0.indexOf(sorti)+d+l0.length)%l0.length];
  if(estCoffret(b)||estCoffret(sorti)){await rentrer();return sortir(b)}
  occupe=true;jV++;const l=innerWidth*plan.s*.9;await animer(230,t=>{heros.dx=-d*l*t;placerHeros()},{courbe:t=>t*t});
  sorti.m.visible=true;sorti=b;b.m.visible=false;legende(b);cote=premier(b);marquer();await vetir(b);heros.ouvrir(0);yaw=tang=0;
  await animer(330,t=>{heros.dx=d*l*(1-t);yaw=REPOS+d*.9*(1-t);placerHeros()},{courbe:sortie});occupe=false}

/* ---------- coffrets ---------- */
async function batirBoitier(b){const c=std({color:new THREE.Color(teinte(b)).multiplyScalar(.75),roughness:.42,metalness:.1}),t=std({map:await texTranche(b),roughness:.36,metalness:.05});b.mats={t,c};return new THREE.Mesh(geoFerme,[t,c,c])}
async function batirCoffret(c){const T=epais(c),LC=long(c),HC=haute(c),q=1.6,tx=async v=>std({map:c[v]?await photo(c[v]):texture(peindreCoffret(c,v,T,3.4)),roughness:.5}),bord=std({color:c.bord?new THREE.Color(c.bord):new THREE.Color(teinte(c)).multiplyScalar(.6),roughness:.6}),noir=std({color:'#120d0e',roughness:.9});
  const g=new THREE.Group(),A=(a,b,d,x,y,z,m)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(a,b,d),m);k.position.set(x,y,z);g.add(k)},[f,d,t]=await Promise.all(['face','dos','tranche'].map(tx));
  // carton ouvert du côté opposé à la tranche ; ordre des côtés : +x -x +y -y +z -z
  A(LC,HC,q,0,HC/2,T/2-q/2,[bord,bord,bord,bord,f,noir]);A(LC,HC,q,0,HC/2,-T/2+q/2,[bord,bord,bord,bord,noir,d]);A(q,HC,T,-LC/2+q/2-.05,HC/2,0,[noir,t,bord,bord,bord,bord]);
  A(LC,q,T-2*q,0,HC-q/2,0,[bord,bord,bord,noir,bord,bord]);A(LC,q,T-2*q,0,q/2,0,[bord,bord,noir,bord,bord,bord]);for(const[n,y,rx]of[['haut',HC+.06,-Math.PI/2],['bas',-.06,Math.PI/2]])if(c[n]){const k=new THREE.Mesh(new THREE.PlaneGeometry(LC,T),std({map:await photo(c[n]),roughness:.5}));k.rotation.x=rx;k.position.y=y;g.add(k)}
  // couvercle : ferme le côté ouvert tant que les boîtiers sont rangés
  if(c.couvercle){const k=new THREE.Mesh(new THREE.PlaneGeometry(T,HC),std({map:await photo(c.couvercle),roughness:.5}));k.rotation.y=Math.PI/2;k.position.set(LC/2+.05,HC/2,0);g.add(k);g.userData.couvercle=k}
  // l'intérieur, visible une fois la boîte ouverte
  if(c.interieur){const k=new THREE.Mesh(new THREE.PlaneGeometry(T-2*q,HC-2*q),std({map:await photo(c.interieur),roughness:.8}));k.rotation.y=Math.PI/2;k.position.set(LC/2-q,HC/2,0);g.add(k);g.userData.interieur=k;k.visible=false}
  c.contenu.forEach(k=>{k.dans=c;k.pop=0;k.p={face:true}});return g}
let coffret=null,cYaw=0,decalY=0,jC=0;
const C_REPOS=.62;
function planEtal(c){const w=innerWidth,h=innerHeight,ht=$('cartel').offsetHeight+16,hb=$('vues').offsetHeight+22,ah=Math.max(180,h-ht-hb),debout=w<h*1.05,aw=debout?w-32:w*.84,n=c.contenu.length,T=epais(c),LC=long(c),HC=haute(c),bl=LC*Math.cos(C_REPOS)+T*Math.sin(C_REPOS),cw=DOS+14,ch=HAUT+14;let M=null;
  for(let q=1;q<=n;q++){const l=Math.ceil(n/q),W=debout?Math.max(bl,q*cw):bl+34+q*cw,H=debout?HC+22+l*ch:Math.max(HC,l*ch),k=Math.max(W/aw,H/ah,.36);if(!M||k<M.k)M={k,q,l,W,H}}
  const{k,q,l,W,H}=M,D=k*h/2/TAN,e=Math.min(1,(plan.camZ-260)/D),z=plan.camZ-D*e,cy=(h/2-(ht+ah/2))*k,box=debout?{x:0,y:cy+H/2-HC,z}:{x:-W/2+bl/2,y:cy-HC/2,z};
  const pos=c.contenu.map((_,i)=>{const L0=Math.floor(i/q),nb=Math.min(q,n-L0*q),x0=debout?0:W/2-q*cw/2;return{x:e*(x0+((i%q)-(nb-1)/2)*cw),y:e*(debout?cy+H/2-HC-22-(L0+1)*ch+8:cy+l*ch/2-(L0+1)*ch+7),z,ry:.16,rx:0,s:e}});return{box:{x:box.x*e,y:box.y*e,z,ry:C_REPOS,rx:0,s:e},pos,chute:h*k*e*1.15}}
// place d'un steelbook rangé dans le coffret, glissé de d mm vers l'extérieur
const dedans=(c,i,d)=>{const b=c.e,q=b.s||1,x=(1+d)*q,z=(i-(c.contenu.length-1)/2)*(c.pas||14.4)*q,co=Math.cos(b.ry),si=Math.sin(b.ry);return{x:b.x+x*co+z*si,y:b.y+3*q,z:b.z-x*si+z*co,ry:b.ry+Math.PI,rx:0,s:q}};
const poserUn=b=>{const e=b.e;b.m.position.set(e.x,e.y+decalY,e.z);b.m.rotation.set(e.rx,e.ry,0);if(b===coffret&&e.rx){const h=haute(b)/2*(e.s||1);b.m.position.y+=h*(1-Math.cos(e.rx));b.m.position.z-=h*Math.sin(e.rx)}b.m.scale.setScalar(e.s||1)};
function poserEtal(){if(!coffret)return;poserUn(coffret);coffret.contenu.forEach(poserUn);aDessiner=true}
const etalY=t=>{decalY=-coffret.pl.chute*t;poserEtal()};
function installerEtal(){const c=coffret;c.pl=planEtal(c);c.e={...c.pl.box,ry:cYaw};c.contenu.forEach((b,i)=>b.e={...c.pl.pos[i]});if(decalY)decalY=-c.pl.chute;poserEtal()}
async function deballer(c){coffret=c;if(c.m.userData.couvercle)c.m.userData.couvercle.visible=false;if(c.m.userData.interieur)c.m.userData.interieur.visible=true;decalY=0;for(const b of c.contenu)if(!b.m){b.m=await batirBoitier(b);b.m.visible=false;scene.add(b.m);await habiller(b)}
  const a={...c.e},p=c.pl=planEtal(c),B=p.box;
  await animer(950,t=>{const kz=sortie(borne(t/.75)),k=doux(borne((t-.18)/.82));c.e={x:a.x+(B.x-a.x)*k,y:a.y+(B.y-a.y)*k,z:a.z+(B.z-a.z)*kz,ry:a.ry+(B.ry-a.ry)*k,rx:0,s:(a.s||1)+((B.s||1)-(a.s||1))*k};poserUn(c);nuit(t)},{courbe:t=>t});cYaw=B.ry;
  await Promise.all(c.contenu.map((b,i)=>{b.e=dedans(c,i,0);poserUn(b);b.m.visible=true;return glisser(c,b,i,p.pos[i],1,i*130)}));poserEtal()}
function glisser(c,b,i,q,sens,retard){return animer(1000,u=>{const t=sens>0?u:1-u,d=dedans(c,i,150*doux(borne(t/.42))),k=doux(borne((t-.3)/.7)),tour=q.ry+2*Math.PI;for(const v of['x','y','z'])b.e[v]=d[v]+(q[v]-d[v])*k;b.e.ry=d.ry+(tour-d.ry)*k;b.e.z+=Math.sin(Math.PI*k)*60;poserUn(b);if(u==1&&sens>0)b.e.ry=q.ry},{retard,courbe:t=>t})}
async function remballer(c){const p=c.pl,n=c.contenu.length,y0=Math.atan2(Math.sin(cYaw),Math.cos(cYaw));jC++;const x0=c.e.rx||0;await animer(260,t=>{c.e.rx=x0*(1-t);c.e.ry=y0+(C_REPOS-y0)*t;poserUn(c)});
  await Promise.all(c.contenu.map((b,i)=>glisser(c,b,i,p.pos[i],-1,(n-1-i)*90)));c.contenu.forEach(b=>b.m.visible=false);
  const a={...c.e},B=etatPlace(c.p,c);await animer(720,t=>{const k=doux(borne(t/.8)),kz=doux(borne((t-.12)/.88));c.e={x:a.x+(B.x-a.x)*k,y:a.y+(B.y-a.y)*k,z:a.z+(B.z-a.z)*kz,ry:a.ry+(B.ry-a.ry)*k,rx:0,s:(a.s||1)+((B.s||1)-(a.s||1))*k};poserUn(c);nuit(1-t)},{courbe:t=>t});c.e=B;c.m.scale.setScalar(1);poser(c);if(c.m.userData.couvercle)c.m.userData.couvercle.visible=true;if(c.m.userData.interieur)c.m.userData.interieur.visible=false;coffret=null}
async function choisir(b){if(occupe||sorti!==b.dans)return;occupe=true;sorti=b;cote=premier(b);legende(b);marquer();await vetir(b);await envol(b,t=>etalY(doux(t)));occupe=false;placerHeros()}
function retourner(){if(occupe||!coffret)return;const n=Math.round(cYaw/Math.PI)+1;tournerCoffret(n*Math.PI+(n%2?-C_REPOS:C_REPOS))}
function tournerCoffret(y1){const j=++jC,y0=cYaw,x0=coffret.e.rx||0;animer(620,t=>{if(j!=jC)return;cYaw=y0+(y1-y0)*t;coffret.e.ry=cYaw;coffret.e.rx=x0*(1-t);poserEtal()})}
const rayon=new THREE.Raycaster();
function touche(px,py){rayon.setFromCamera(new THREE.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),cam);const h=rayon.intersectObjects([coffret.m,...coffret.contenu.map(b=>b.m)],true)[0];if(!h)return null;return coffret.contenu.find(b=>b.m===h.object)||coffret}

/* ---------- objets sortis d'un coffret ---------- */
$('o-prec').onclick=()=>{iObj=(iObj-1+objs.length)%objs.length;montrerObjet()};$('o-suiv').onclick=()=>{iObj=(iObj+1)%objs.length;montrerObjet()};$('o-fermer').onclick=()=>{const p=pile.pop();jR++;if(!p)return $('objets').close();objs=p.objs;if(p.grille)return montrerGrille(false);iObj=p.iObj;montrerObjet(p.verso)};
const table=$('o-table');let pris=null;
table.addEventListener('pointerdown',e=>{if(grille)return;try{table.setPointerCapture(e.pointerId)}catch{}jR++;pris={x:e.clientX,y:e.clientY,t:performance.now(),bouge:false};tObj={x:e.clientX-incl.x*4,y:e.clientY-incl.y*4}});
table.addEventListener('pointermove',e=>{if(!pris)return;const dx=e.clientX-pris.x;if(Math.hypot(dx,e.clientY-pris.y)>8)pris.bouge=true;if(!pris.bouge)return;
  if(objs[iObj].dos)return tourne(borne(dx*180/Math.min(innerWidth*.7,420),-180,180));
  incl={x:borne((e.clientX-tObj.x)/4,-28,28),y:borne((e.clientY-tObj.y)/4,-18,18)};pencher()});
for(const n of['pointerup','pointercancel'])table.addEventListener(n,e=>{const p=pris;pris=null;tObj=null;if(!p)return;const o=objs[iObj];
  if(!p.bouge){if(n!='pointerup')return;if(verso&&o.dedans)ouvrirPli();else if(o.dos)poserFace(e.clientX<innerWidth/2?-180:180);return}
  if(o.dos){const vif=Math.abs(e.clientX-p.x)>40&&performance.now()-p.t<300;poserFace(Math.abs(angle)>70||vif?Math.sign(angle)*180:0)}});
table.addEventListener('keydown',e=>{if(e.key!='Enter')return;const o=objs[iObj];if(grille)return;if(verso&&o.dedans)ouvrirPli();else if(o.dos)poserFace(180)});

/* ---------- gestes ---------- */
let g0=null;
toile.addEventListener('pointerdown',e=>{if(occupe)return;try{toile.setPointerCapture(e.pointerId)}catch{}g0={x:e.clientX,y:e.clientY,lx:e.clientX,t:performance.now(),yaw,tang,b:false};if(!sorti)viser(plusProche(e.clientX,e.clientY));else if(estCoffret(sorti)){jC++;vit=0;g0.cible=touche(e.clientX,e.clientY);g0.yaw=cYaw}else{jV++;vit=0}});
toile.addEventListener('pointermove',e=>{if(sorti){if(!g0||occupe)return;const dx=e.clientX-g0.x,dy=e.clientY-g0.y;if(Math.hypot(dx,dy)>6)g0.b=true;if(!g0.b)return;const k=Math.PI/Math.min(innerWidth*.72,520);if(estCoffret(sorti)){vit=(e.clientX-g0.lx)*k;g0.lx=e.clientX;cYaw=coffret.e.ry=g0.yaw+dx*k;coffret.e.rx=borne(dy*k*.6,-.9,.9);poserEtal();return}yaw=g0.yaw+dx*k;tang=borne(g0.tang+dy*k*.5,-.6,.6);vit=(e.clientX-g0.lx)*k;g0.lx=e.clientX;placerHeros();return}
  if(occupe)return;if(g0||e.pointerType=='mouse')viser(plusProche(e.clientX,e.clientY))});
const lacher=e=>{const g=g0;g0=null;if(!g||occupe)return;if(!sorti){const b=ordre[vise];if(e.type=='pointerup'&&b)sortir(b);else viser(-1);return}
  if(estCoffret(sorti)){if(g.b){const n=Math.round((cYaw+vit*7)/Math.PI);tournerCoffret(n*Math.PI+(n%2?-C_REPOS:C_REPOS))}else if(!g.cible)rentrer();else if(g.cible===coffret){const n=Math.round(cYaw/Math.PI)+1;tournerCoffret(n*Math.PI+(n%2?-C_REPOS:C_REPOS))}else choisir(g.cible);return}
  if(!g.b){const dehors=Math.abs(e.clientX-innerWidth/2)>innerWidth*.47;if(dehors)rentrer();else if(sorti.touches&&cote=='int')voirObjets(sorti,sorti.touches[e.clientX<innerWidth/2?0:1],{x:e.clientX,y:e.clientY});else montrer(cote=='four'?'face':heros.ouvert>.5?'face':'int');return}
  // on repose le boîtier sur le côté le plus proche du geste
  const f=cote=='four',n=f&&!sorti.fourreauDos?2*Math.round((yaw+vit*3)/(2*Math.PI)):Math.round((yaw+vit*7)/Math.PI),envers=Math.abs(n)%2==1,o=heros.ouvert>.5,y1=n*Math.PI+(o?0:envers?-REPOS:REPOS);if(f)ANGLE.four=envers?Math.PI-REPOS:REPOS;cote=f?'four':o?(envers?'ext':'int'):(envers?'dos':'face');marquer();const j=++jV,y0=yaw,t0=tang;animer(520,t=>{if(j!=jV)return;yaw=y0+(y1-y0)*t;tang=t0*(1-t);placerHeros()},{courbe:sortie})};
toile.addEventListener('pointerup',lacher);toile.addEventListener('pointercancel',lacher);toile.addEventListener('pointerleave',()=>{if(!g0&&!sorti)viser(-1)});

$('tri').onclick=e=>{const v=e.target.dataset?.v;if(!v||v==tri||occupe)return;tri=v;garder('biblio-tri',v);viser(-1);ranger(true)};
$('cotes').onclick=e=>{const v=e.target.dataset?.v;if(!v||!sorti||occupe)return;if(v=='four')ANGLE.four=cote=='four'&&sorti.fourreauDos&&ANGLE.four==REPOS?Math.PI-REPOS:REPOS;montrer(v)};
$('disques').onclick=()=>{if(sorti&&!occupe){const v=heros.sansDisques>.5?0:1;disques(v);$('disques').textContent=$('disques').textContent.replace(/^\S+/,v?'Remettre':'Retirer')}};$('fermer').onclick=rentrer;$('b-objets').onclick=()=>{if(sorti&&!occupe)voirObjets(sorti)};
$('b-jcard').onclick=async()=>{const b=sorti;if(!b||occupe)return;sansJ=!sansJ;const t=await photo(sansJ?b.sansJcard:b.fourreauDos);if(sorti!==b)return;heros.mD.map?.dispose();heros.mD.map=t;heros.mD.needsUpdate=true;$('b-jcard').textContent=sansJ?'Remettre la J-card':'Retirer la J-card';ANGLE.four=Math.PI-REPOS;montrer('four')};$('prec').onclick=()=>voisin(-1);$('suiv').onclick=()=>voisin(1);
$('hasard').onclick=()=>{const t=ordre.flatMap(b=>b.contenu||[b]);sortir(t[Math.floor(Math.random()*t.length)])};
const plat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function filtrer(){const q=plat($('q').value.trim()),l=livres.flatMap(b=>[b,...(b.contenu||[])]).sort(TRIS.titre).filter(b=>plat(b.titre+' '+(b.vo||'')+' '+b.annee+' '+(b.dans?.titre||'')).includes(q));$('liste').replaceChildren(...l.map(b=>{const li=document.createElement('li'),k=document.createElement('button'),i=document.createElement('i'),t=document.createElement('b'),a=document.createElement('span');k.type='button';i.style.background=teinte(b);t.textContent=b.titre;a.textContent=estCoffret(b)?'Coffret':b.dans?'En coffret, '+b.annee:b.annee;k.append(i,t,a);k.onclick=()=>{$('recherche').close();sortir(b)};li.append(k);return li}));$('rien').hidden=l.length>0;$('liste').hidden=!l.length}
$('chercher').onclick=()=>{if(occupe)return;viser(-1);$('q').value='';filtrer();$('recherche').showModal();$('q').focus()};$('q').oninput=filtrer;$('q-fermer').onclick=()=>$('recherche').close();
addEventListener('keydown',e=>{if($('recherche').open||$('objets').open)return;if(sorti){if(e.key=='Escape')rentrer();else if(e.key=='ArrowRight')voisin(1);else if(e.key=='ArrowLeft')voisin(-1);return}
  if(document.activeElement!=toile)return;const n=ordre.length,v=vise;if(e.key=='ArrowRight')viser((v+1)%n);else if(e.key=='ArrowLeft')viser((v-1+n)%n);else if(e.key=='ArrowDown'||e.key=='ArrowUp'){const p=plan.places[Math.max(0,v)],r=(p.r+(e.key=='ArrowDown'?1:-1)+plan.r)%plan.r;let m=0,d=1e9;plan.places.forEach((q,i)=>{if(q.r==r&&Math.abs(q.x-p.x)<d){d=Math.abs(q.x-p.x);m=i}});viser(m)}else if((e.key=='Enter'||e.key==' ')&&v>=0)sortir(ordre[v]);else return;e.preventDefault()});

/* ---------- boucle : on ne dessine que si quelque chose bouge ---------- */
function boucle(){const n=performance.now();if(anims.size){aDessiner=true;for(const a of[...anims]){if(n<a.t0)continue;const t=borne((n-a.t0)/a.ms);a.f(a.courbe(t));if(t>=1){anims.delete(a);a.ok()}}}
  if(aDessiner){aDessiner=false;rendu.render(scene,cam)}requestAnimationFrame(boucle)}

async function demarrer(){
  livres=(await Promise.all(['collection.json?v=50ffbc0f','harry.json?v=50ffbc0f'].map(async u=>(await fetch(u)).json()))).flat();
  await Promise.race([Promise.allSettled(FONT_LOADS.map(f=>document.fonts.load(f,'Éa4'))),new Promise(r=>setTimeout(r,3500))]);
  const tous=livres.flatMap(b=>b.contenu||[b]),n=tous.length,nc=livres.filter(estCoffret).length,demo=tous.filter(b=>b.demo).length;$('compte').textContent=`${n} steelbooks`+(nc?`, ${nc} coffret${nc>1?'s':''}`:'')+(demo==n?' (visuels inventés)':demo?`, dont ${demo} inventés`:'');
  for(const b of livres){b.pop=0;b.m=estCoffret(b)?await batirCoffret(b):await batirBoitier(b);scene.add(b.m)}
  cadrer();toile.classList.add('pret');requestAnimationFrame(boucle);
  for(let i=0;i<8;i++)animer(520,t=>{L.uOn.value[i]=t<.18?t*2.2:t<.3?.12:t},{retard:180+i*170,courbe:t=>t});
  let j;addEventListener('resize',()=>{clearTimeout(j);j=setTimeout(cadrer,60)});window.__b={livres,sortir,montrer,get etui(){return heros.etui},rentrer,choisir,voisin,get plan(){return plan},get occupe(){return occupe},rendu}}
demarrer().catch(e=>{console.error(e);$('compte').textContent="L'étagère ne s'est pas affichée. Recharge la page, avec la connexion active."});
