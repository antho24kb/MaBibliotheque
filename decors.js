// Jaquettes de démonstration : dessinées en code, en millimètres (dos 135 | tranche 14 | face 135, hauteur 172).
export const W=284, H=172, DOS=135, TR=14;
const CF=216.5, CD=67.5; // centres de la face et du dos
export const PALETTES={
  rouge:['#2b0710','#a3162b','#ff6b4a','#ffe2b8'], orange:['#3a1206','#c8501b','#ffab4a','#fff0cf'],
  ocre:['#33230a','#b9861f','#f6cf63','#fff6d8'], vert:['#0c2417','#2f7a4b','#a6d98a','#f4ffd9'],
  emeraude:['#04231f','#0f7d6c','#67d9c0','#eafff6'], cyan:['#05222f','#12749a','#6fd0ec','#f0fcff'],
  bleu:['#08123a','#2346b8','#7ea2ff','#f2f0ff'], violet:['#1b0b3a','#6230b0','#c193ff','#ffe9f7'],
  magenta:['#32062c','#b01f7c','#ff86bd','#fff0e6'], acier:['#0d0f12','#4a525c','#b9c3cd','#ffffff'],
  creme:['#6b2f22','#d8b98a','#f3e2bf','#fff8e6'], neige:['#2f4a5f','#8fb0c6','#e6f1f6','#ffffff']};
const FONTS={anton:['Anton',1,1.02],cinzel:['Cinzel',.84,1.12,700],abril:['Abril Fatface',.92,1.04],syncopate:['Syncopate',.66,1.2,700],righteous:['Righteous',.9,1.05]};
export const FONT_LOADS=Object.values(FONTS).map(f=>`${f[3]||400} 20px "${f[0]}"`);

const rng=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const mix=(a,b,t)=>{const p=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const lin=(g,x0,y0,x1,y1,...s)=>{const l=g.createLinearGradient(x0,y0,x1,y1);s.forEach((c,i)=>l.addColorStop(i/(s.length-1),c));return l};
const rad=(g,x,y,r0,r1,...s)=>{const l=g.createRadialGradient(x,y,r0,x,y,r1);s.forEach((c,i)=>l.addColorStop(i/(s.length-1),c));return l};
const fond=(g,...s)=>{g.fillStyle=lin(g,0,0,0,H,...s);g.fillRect(-2,-2,W+4,H+4)};
const disque=(g,x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const poly=(g,f,...p)=>{g.fillStyle=f;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
const etoiles=(g,r,c,n,yMax)=>{g.fillStyle=c;for(let i=0;i<n;i++){g.globalAlpha=.25+r()*.75;const s=.15+r()*.45;g.fillRect(r()*W,r()*yMax,s,s)}g.globalAlpha=1};

const D={
 dunes(g,r,[a,b,c,d]){fond(g,b,mix(b,c,.6),c);disque(g,CF,78,31,lin(g,0,47,0,109,d,mix(d,c,.6)));disque(g,CD,66,12,mix(c,d,.6));
  for(let i=0;i<5;i++){const y=94+i*16,p=r()*6,k=.016+r()*.012,A=9+r()*5,f=x=>y+Math.sin(x*k+p)*A+Math.sin(x*k*2.3+p*2)*3;
   g.fillStyle=mix(mix(b,c,.35),a,i/4);g.beginPath();g.moveTo(-2,H+2);for(let x=-2;x<=W+2;x+=2)g.lineTo(x,f(x));g.lineTo(W+2,H+2);g.fill();
   g.strokeStyle=mix(c,b,i/4);g.lineWidth=.5;g.globalAlpha=.7;g.beginPath();for(let x=-2;x<=W+2;x+=2)g.lineTo(x,f(x));g.stroke();g.globalAlpha=1;
   if(i==1){g.fillStyle=a;const x=CF+6,yy=f(x);g.fillRect(x-.8,yy-7,1.6,7);disque(g,x,yy-8,1.1,a);poly(g,a,[x-.8,yy-6],[x-3.4,yy-1],[x,yy-2])}}},
 ville(g,r,[a,b,c,d]){fond(g,a,b,mix(b,c,.8));etoiles(g,r,d,70,70);disque(g,CF+22,42,17,d);disque(g,CF+22,42,30,rad(g,CF+22,42,17,30,c+'66',c+'00'));
  for(let k=0;k<3;k++){let x=-4;while(x<W){const w=8+r()*13,h=(38+r()*46)*(1.12-k*.22),y=H-h-(2-k)*7;g.fillStyle=mix(mix(b,c,.35),a,.35+k*.32);g.fillRect(x,y,w+.3,H-y);
    if(r()<.3)g.fillRect(x+w/2-.4,y-8,.8,8);
    if(k)for(let yy=y+4;yy<H-3;yy+=4.2)for(let xx=x+2;xx<x+w-2;xx+=3)if(r()<.34){g.fillStyle=r()<.7?c:d;g.globalAlpha=.35+r()*.65;g.fillRect(xx,yy,1.3,2);g.globalAlpha=1}
    x+=w+(r()<.25?2:0)}}},
 mer(g,r,[a,b,c,d]){fond(g,a,b,c,b,a);const h=100;disque(g,CF,h-24,26,lin(g,0,h-50,0,h+2,d,c));g.fillStyle=lin(g,0,h,0,H,mix(b,c,.4),a);g.fillRect(-2,h,W+4,H-h+2);
  for(let i=0;i<26;i++){const y=h+1.5+i*i*.105+i*.7,w=26-i*.5+r()*16;g.fillStyle=d;g.globalAlpha=.85-i*.03;g.fillRect(CF-w/2+(r()-.5)*7,y,w,.5+i*.05)}
  g.globalAlpha=.5;g.fillStyle=c;for(let i=0;i<90;i++){const q=r();g.fillRect(r()*W,h+3+q*q*76,4+q*14,.35+q*.4)}g.globalAlpha=1;
  const x=CF-20,y=h+17;poly(g,a,[x-9,y],[x+10,y],[x+6,y+4.4],[x-6,y+4.4]);poly(g,a,[x-.5,y-1],[x-.5,y-19],[x+8,y-1]);poly(g,mix(a,b,.5),[x-1.6,y-1],[x-1.6,y-15],[x-7.5,y-1])},
 foret(g,r,[a,b,c,d]){fond(g,mix(b,c,.5),c,mix(c,d,.35),b);disque(g,CF,74,44,rad(g,CF,74,2,44,d,d+'00'));
  for(let k=0;k<4;k++){for(let i=0;i<30-k*5;i++){const x=r()*(W+20)-10,w=.8+k*1.5+r()*(1+k);if(k>1&&Math.abs(x-CF)<17-k*1.5)continue;poly(g,mix(mix(c,b,.45),a,k/3),[x-w*.35,-2],[x+w*.35,-2],[x+w*.6,H+2],[x-w*.6,H+2]);
    if(k>1)for(let j=0;j<4;j++){const y=8+r()*70,s=r()<.5?-1:1,L=6+r()*10;poly(g,mix(b,a,k/3),[x,y],[x+s*L,y-L*.55],[x,y+1.1])}}
   g.fillStyle=lin(g,0,100,0,H,c+'00',mix(c,b,k/4)+'66');g.fillRect(-2,100,W+4,H)}
  g.fillStyle=a;g.beginPath();g.moveTo(-2,H+2);for(let x=-2;x<=W+2;x+=3)g.lineTo(x,155+Math.sin(x*.05)*3+r()*1.6);g.lineTo(W+2,H+2);g.fill();
  const x=CF,y=156;g.fillRect(x-1.7,y-13,3.4,13);disque(g,x,y-14.6,1.9,a);disque(g,x+4,y-7,1,d);disque(g,x+4,y-7,7,rad(g,x+4,y-7,.6,7,d+'cc',d+'00'))},
 pics(g,r,[a,b,c,d]){fond(g,b,mix(b,c,.7),mix(c,d,.4));etoiles(g,r,d,50,60);
  const M=(x,y,w,l,o)=>{poly(g,l,[x,y],[x-w,H+2],[x+w*.12,H+2],[x-w*.06,y+w*.55]);poly(g,o,[x,y],[x-w*.06,y+w*.55],[x+w*.12,H+2],[x+w,H+2]);const s=w*.2;poly(g,d,[x,y],[x-s*.72,y+s*1.1],[x-s*.3,y+s*.86],[x-s*.02,y+s*1.35]);poly(g,mix(d,o,.4),[x,y],[x-s*.02,y+s*1.35],[x+s*.35,y+s*.8],[x+s*.72,y+s*1.1])};
  for(let i=0;i<8;i++)M(i*42+r()*18-6,78+r()*18,48+r()*14,mix(c,b,.35),mix(c,b,.6));
  M(CD+8,70,70,mix(b,c,.35),mix(b,a,.35));M(CF-4,46,86,mix(b,c,.28),mix(b,a,.55));
  for(let i=0;i<7;i++){const x=i*50-8+r()*20,y=126+r()*16;poly(g,mix(a,b,.25),[x,y],[x-48,H+2],[x+4,H+2]);poly(g,a,[x,y],[x+4,H+2],[x+50,H+2])}},
 orbite(g,r,[a,b,c,d]){fond(g,a,mix(a,b,.55),a);etoiles(g,r,d,260,H);disque(g,CD,120,80,rad(g,CD,120,4,80,b+'aa',b+'00'));
  const x=CF,y=88,R=33;disque(g,x,y,70,rad(g,x,y,30,70,c+'55',c+'00'));g.save();g.translate(x,y);g.rotate(-.38);
  const an=(s,e)=>{for(let i=0;i<7;i++){g.strokeStyle=[c,d,b,c,mix(b,c,.5),d,c][i];g.globalAlpha=.4+(i%3)*.25;g.lineWidth=1.5;g.beginPath();g.ellipse(0,0,43+i*2.2,(43+i*2.2)*.24,0,s,e);g.stroke()}g.globalAlpha=1};
  an(Math.PI,7);g.save();g.beginPath();g.arc(0,0,R,0,7);g.clip();g.fillStyle=lin(g,0,-R,0,R,d,c,b,mix(b,a,.6));g.fillRect(-R,-R,2*R,2*R);g.globalAlpha=.3;for(let i=0;i<8;i++){g.fillStyle=i%2?a:d;g.fillRect(-R,-R+i*8+r()*4,2*R,1+r()*3)}g.globalAlpha=1;disque(g,13,9,R*1.7,rad(g,-12,-14,20,R*1.75,a+'00',a+'ee'));g.restore();an(0,Math.PI);g.restore();
  disque(g,CD-18,56,9,lin(g,0,47,0,65,c,a));disque(g,CF+45,30,4,lin(g,0,26,0,34,d,b))},
 porte(g,r,[a,b,c,d]){for(const cx of[CF,CD]){g.save();g.beginPath();g.rect(cx==CF?DOS+7:-2,-2,150,H+4);g.clip();const cy=94;for(let i=0;i<9;i++){const k=Math.pow(1-i/9.6,1.35),w=72*k+6,h=100*k+12;g.fillStyle=mix(i%2?a:mix(a,b,.75),i%2?b:c,i/11);g.fillRect(cx-w,cy-h,2*w,2*h)}
   g.fillStyle=lin(g,0,cy-20,0,cy+14,d,c);g.fillRect(cx-7,cy-18,14,31);poly(g,d+'55',[cx-7,cy+13],[cx+7,cy+13],[cx+46,H+2],[cx-46,H+2]);
   if(cx==CF){g.fillStyle=a;g.fillRect(cx-2,cy-1,4,14);disque(g,cx,cy-3,2.1,a);poly(g,a+'99',[cx-2,cy+13],[cx+2,cy+13],[cx+9,H+2],[cx-9,H+2])}g.restore()}},
 cercles(g,r,[a,b,c,d]){fond(g,b,b);const T=(x,y,n,s)=>{for(let i=n;i>0;i--)disque(g,x+Math.sin(i*.55)*i*.55,y+Math.cos(i*.55)*i*.55,i*s,[a,c,a,b,d,b][i%6])};
  T(CD,98,11,4.4);g.save();g.beginPath();g.rect(DOS+7,-2,150,H+4);g.clip();T(CF,92,19,4.6);disque(g,CF,92,5,d);g.restore()},
 route(g,r,[a,b,c,d]){fond(g,a,b,c);const h=88;disque(g,CF,h,40,rad(g,CF,h,3,40,d,d+'00'));
  g.fillStyle=mix(a,b,.55);g.beginPath();g.moveTo(-2,h+2);for(let x=-2;x<=W+2;x+=6)g.lineTo(x,h-3-Math.abs(Math.sin(x*.043))*12-r()*2);g.lineTo(W+2,h+2);g.fill();
  g.fillStyle=lin(g,0,h,0,H,mix(b,a,.5),a);g.fillRect(-2,h,W+4,H);poly(g,mix(a,'#000000',.45),[CF-1,h],[CF+1,h],[CF+62,H+2],[CF-62,H+2]);
  for(const s of[-1,1])poly(g,c,[CF+s,h],[CF+s*1.1,h],[CF+s*58,H+2],[CF+s*54,H+2]);
  for(let i=0;i<8;i++){const t=(i/8)**2,u=((i+.5)/8)**2,Y=v=>h+v*84;poly(g,d,[CF-t*2,Y(t)],[CF+t*2,Y(t)],[CF+u*2,Y(u)],[CF-u*2,Y(u)])}
  for(const s of[-3.4,3.4]){disque(g,CF+11+s,h+17,9,rad(g,CF+11+s,h+17,.5,9,d,d+'00'));disque(g,CF+11+s,h+17,1.3,d)}
  for(let i=0;i<6;i++){const k=(i+1)/6,x=CF-10-k*k*120,y=h+k*k*40,l=6+k*k*62;g.fillStyle=a;g.fillRect(x,y-l,.7+k*1.8,l);g.fillRect(x-k*5,y-l*.92,k*11,.4+k*.8)}},
 phare(g,r,[a,b,c,d]){fond(g,a,b,mix(b,c,.7));etoiles(g,r,d,90,90);const x=CF+14,y=62;for(const s of[-1,1])poly(g,lin(g,x,0,x+s*170,0,d,d+'00'),[x,y-1.5],[x+s*190,y-34],[x+s*190,y+14],[x,y+1.5]);
  g.fillStyle=lin(g,0,126,0,H,mix(b,a,.3),a);g.fillRect(-2,126,W+4,50);g.fillStyle=c;g.globalAlpha=.4;for(let i=0;i<70;i++){const q=r();g.fillRect(r()*W,128+q*44,3+q*10,.4)}g.globalAlpha=1;
  poly(g,a,[x-40,H+2],[x-26,136],[x-12,129],[x+14,128],[x+30,140],[x+52,H+2]);
  const w=t=>5+t*4.5;for(let i=0;i<6;i++){const t0=i/6,t1=(i+1)/6,Y=t=>70+t*60;poly(g,i%2?c:d,[x-w(t0),Y(t0)],[x+w(t0),Y(t0)],[x+w(t1),Y(t1)],[x-w(t1),Y(t1)]);poly(g,a+'77',[x+w(t0)*.1,Y(t0)],[x+w(t0),Y(t0)],[x+w(t1),Y(t1)],[x+w(t1)*.1,Y(t1)])}
  g.fillStyle=a;g.fillRect(x-7.5,68,15,2.4);g.fillRect(x-4.6,55,9.2,1.6);poly(g,a,[x-5,55],[x+5,55],[x,48]);g.fillStyle=d;g.fillRect(x-3.6,56.6,7.2,11.4);disque(g,x,y,24,rad(g,x,y,1,24,d,d+'00'))},
 eclats(g,r,[a,b,c,d]){fond(g,b,a);const P=(cx,cy,n,s)=>{const A=[...Array(n)].map((_,i)=>i/n*6.283+r()*.24);[78,46,22].forEach((R,k)=>{for(let i=0;i<n;i++){const p=A[i],q=A[(i+1)%n]+(i==n-1?6.283:0),m=(p+q)/2,o=R*s*(.8+r()*.4),j=R*s*.34,at=(t,l)=>[cx+Math.cos(t)*l,cy+Math.sin(t)*l*1.15];
    poly(g,[a,b,c,mix(b,c,.5),mix(a,b,.5),d][Math.floor(r()*(k?5.6:4.8))],at(p,j),at(p+.05,o),at(m,o*(1+r()*.25)),at(m,j));poly(g,[a,b,mix(b,c,.4),mix(a,b,.6)][Math.floor(r()*4)],at(m,j),at(m,o),at(q-.03,o*.96),at(q,j))}})};
  P(CD,104,9,.72);g.save();g.beginPath();g.rect(DOS+7,-2,150,H+4);g.clip();P(CF,98,13,1.02);disque(g,CF,98,7,d);g.restore()}
};
const HAUT={dunes:1,ville:0,mer:1,foret:0,pics:1,orbite:0,porte:1,cercles:1,route:1,phare:1,eclats:1};

function lignes(g,t,max,px){const w=t.split(' ');let L=[];for(const m of w){const e=L.length?L[L.length-1]+' '+m:m;if(L.length&&g.measureText(e).width<=max)L[L.length-1]=e;else L.push(m)}return L}
function titre(g,b,p){const[f,k,lh,wt=400]=FONTS[b.demo.police],t=b.demo.police=='abril'?b.titre:b.titre.toUpperCase();let s=25*k,L;
  for(;s>5;s-=.5){g.font=`${wt} ${s}px "${f}"`;L=lignes(g,t,113,s);if(L.length<=3&&L.every(l=>g.measureText(l).width<=113)&&L.length*s*lh<(HAUT[b.demo.decor]?35:48))break}
  const h=L.length*s*lh,y0=HAUT[b.demo.decor]?9:H-13-h;
  const sh=HAUT[b.demo.decor];g.fillStyle=lin(g,0,sh?0:H,0,sh?58:H-62,p[0]+'cc',p[0]+'00');g.fillRect(DOS+TR,sh?0:H-62,DOS,62);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=p[3];L.forEach((l,i)=>g.fillText(l,CF,y0+(i+.54)*s*lh))}
function tranche(g,b,p,r){const v=Math.floor(r()*3);g.fillStyle=v==0?p[0]:v==1?p[1]:lin(g,0,0,0,H,p[1],p[0]);g.fillRect(DOS,0,TR,H);
  const[f,k,,wt=400]=FONTS[b.demo.police],t=b.demo.police=='abril'?b.titre:b.titre.toUpperCase();let s=9.4*k;do{g.font=`${wt} ${s}px "${f}"`;s-=.2}while(g.measureText(t).width>128);
  g.save();g.translate(DOS+TR/2,H/2+4);g.rotate(Math.PI/2);g.textAlign='center';g.textBaseline='middle';g.fillStyle=v==1&&(b.demo.palette=='creme'||b.demo.palette=='neige')?p[0]:p[3];g.fillText(t,0,.4);g.restore();
  g.fillStyle=p[2];g.fillRect(DOS+3,8.5,TR-6,5.6);g.fillStyle=p[0];g.font='400 4.6px Anton';g.textAlign='center';g.textBaseline='middle';g.fillText(b.format=='4K'?'4K':'BD',DOS+TR/2,11.5)}
function rondelle(g,x,y,p,t){const R=59;disque(g,x+1.2,y+1.8,R+1,'#0007');disque(g,x,y,R,rad(g,x,y,10,R,p[1],p[2],p[1]));const c=g.createConicGradient(.6,x,y);[[0,'0'],[.08,'5'],[.16,'0'],[.42,'0'],[.5,'6'],[.6,'0'],[1,'0']].forEach(([o,a])=>c.addColorStop(o,'#ffffff'+a+a));disque(g,x,y,R,c);
  g.strokeStyle=p[3]+'88';g.lineWidth=.4;for(const q of[R-1.2,23,20]){g.beginPath();g.arc(x,y,q,0,7);g.stroke()}disque(g,x,y,18,'#cfd4d8');disque(g,x,y,10,'#1a1c1f');for(let i=0;i<8;i++){g.fillStyle='#3a3e43';g.save();g.translate(x,y);g.rotate(i*.785);g.fillRect(2.5,-1.1,4.6,2.2);g.restore()}
  g.fillStyle=p[3];g.textAlign='center';g.font='400 7px Anton';g.fillText(t,x,y+36)}

// vue : 'ext' (déplié, côté illustration) ou 'int' (déplié, côté disques) ; zone en mm ; k = pixels par mm
export function peindre(b,vue,[x,w],k){
  const cv=document.createElement('canvas');cv.width=Math.round(w*k);cv.height=Math.round(H*k);const g=cv.getContext('2d');g.scale(cv.width/w,cv.height/H);g.translate(-x,0);
  const p=PALETTES[b.demo.palette],r=rng(b.id+(vue=='int'?'-int':''));
  if(vue=='ext'){D[b.demo.decor](g,r,p);titre(g,b,p);tranche(g,b,p,rng(b.id+'t'))}
  else{const q=[mix(p[0],'#000000',.35),mix(p[1],p[0],.5),mix(p[2],p[1],.45),p[3]];g.save();g.translate(W,0);g.scale(-1,1);D[b.demo.decor](g,r,q);g.restore();
    g.fillStyle=p[0];g.fillRect(DOS,0,TR,H);g.fillStyle='#ffffff14';g.fillRect(DOS+2,0,.5,H);g.fillRect(DOS+TR-2.5,0,.5,H);
    g.fillStyle=p[0]+'99';g.fillRect(DOS+TR,0,DOS,H);rondelle(g,CF,H/2,p,b.format=='4K'?'4K ULTRA HD':'BLU-RAY')}
  g.globalAlpha=.05;const n=rng('g');for(let i=0;i<w*5;i++){g.fillStyle=i%2?'#fff':'#000';g.fillRect(x+n()*w,n()*H,.4,.4)}
  return cv}
export const teinte=b=>b.couleur||PALETTES[b.demo.palette][1];

// coffret : tranche large avec un morceau de l'illustration, face et dos en carton
export function peindreCoffret(c,v,T,k){
  if(v!='tranche')return peindre(c,'ext',v=='face'?[DOS+TR,DOS]:[0,DOS],k);
  const cv=document.createElement('canvas');cv.width=Math.round(T*k*1.4);cv.height=Math.round(H*k*1.4);const g=cv.getContext('2d');g.scale(cv.width/T,cv.height/H);const p=PALETTES[c.demo.palette];
  g.save();g.translate(T/2-CF,0);D[c.demo.decor](g,rng(c.id),p);g.restore();g.fillStyle=lin(g,0,0,0,H,p[0]+'ee',p[0]+'99',p[0]+'cc');g.fillRect(0,0,T,H);
  g.fillStyle=p[2];g.fillRect(0,0,T,3);g.fillRect(0,H-3,T,3);
  const[f,q,,wt=400]=FONTS[c.demo.police],t=c.demo.police=='abril'?c.titre:c.titre.toUpperCase();let s=Math.min(T*.44,24)*q;do{g.font=`${wt} ${s}px "${f}"`;s-=.3}while(g.measureText(t).width>132);
  g.save();g.translate(T/2,H/2+7);g.rotate(Math.PI/2);g.textAlign='center';g.textBaseline='middle';g.fillStyle=p[3];g.fillText(t,0,.6);g.restore();
  g.fillStyle=p[2];g.fillRect(T/2-6.5,9,13,8);g.fillStyle=p[0];g.font='400 6.6px Anton';g.textAlign='center';g.textBaseline='middle';g.fillText('4K',T/2,13.3);return cv}

// fourreau : étui en carton, une seule face illustrée, avec un cadre
export function peindreFourreau(b,k){const f=b.demo.fourreau,p=PALETTES[f.palette],cv=document.createElement('canvas');cv.width=Math.round(DOS*k);cv.height=Math.round(H*k);const g=cv.getContext('2d');g.scale(cv.width/DOS,cv.height/H);
  g.save();g.translate(-DOS-TR,0);D[f.decor](g,rng(b.id+'f'),p);titre(g,{...b,demo:{...b.demo,...f}},p);g.restore();g.strokeStyle=p[3];g.lineWidth=.9;g.strokeRect(4.5,4.5,DOS-9,H-9);return cv}
