import { data, en } from './render.js?v=5';
{
const $=i=>document.getElementById(i);
// ---------- Language: English lives in the HTML, Spanish in data-es ----------
const tr=[...document.querySelectorAll('[data-es]')];tr.forEach(e=>e.dataset.en=e.textContent);
let L='en';
const hue=['--sand','--coral','--mint'],pills=()=>document.querySelectorAll('.pills').forEach(d=>{const w=[...d.children].length?[...d.children].map(i=>i.textContent):d.textContent.split(', ');d.replaceChildren(...w.map((x,i)=>{const e=document.createElement('i');e.textContent=x;e.style.setProperty('--c',`var(${hue[i%3]})`);return e}))});
const setLang=l=>{L=l;document.documentElement.lang=l;tr.forEach(e=>e.textContent=e.dataset[l]);pills();window.stackText?.();window.tagText?.();$('lang').checked=l=='es';document.querySelectorAll('[data-tip]').forEach(e=>{const t=e.dataset.tip.split('|')[l=='es'?1:0];e.title=t;e.setAttribute('aria-label',t)})};
let saved;try{saved=localStorage.getItem('lang')}catch{}
if((saved||navigator.language||'en').startsWith('es'))setLang('es');else setLang('en');
$('lang').onchange=()=>{setLang($('lang').checked?'es':'en');try{localStorage.setItem('lang',L)}catch{}};
// ---------- Header ----------
const head=()=>$('top').classList.toggle('on',scrollY>innerHeight*.8);addEventListener('scroll',head,{passive:true});head();
const menu=o=>{$('nav').classList.toggle('open',o);$('menu').setAttribute('aria-expanded',o)};
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'));$('nav').onclick=()=>menu(false);
addEventListener('keydown',e=>e.key=='Escape'&&menu(false));
$('copy').onclick=async()=>{let ok=1;try{await navigator.clipboard.writeText('info@albertoperezgant.com')}catch{ok=0}if(ok){$('copy').textContent=L=='es'?'Copiado':'Copied';setTimeout(()=>$('copy').textContent=$('copy').dataset[L],1800)}};
// ---------- How much is left: a ball rolls along the header, passes each section and bursts at the end ----------
{
const way=$('way'),bar=way.querySelector('i'),roll=$('roll'),disc=roll.firstElementChild,slow=matchMedia('(prefers-reduced-motion:reduce)').matches;
const stops=['expertise','work','experience','stack','contact'].map(id=>{const e=document.createElement('s');way.insertBefore(e,roll);return{e,at:$(id),p:0}});
let span=1,x=0,v=0,raf=0,last=0,ended=false;
const goal=()=>Math.min(1,Math.max(0,scrollY/span));
const map=()=>{span=Math.max(1,document.documentElement.scrollHeight-innerHeight);stops.forEach(o=>{o.p=Math.min(1,(o.at.getBoundingClientRect().top+scrollY-97)/span);o.e.style.left=o.p*100+'%'});go()};
const burst=()=>{for(let i=0;i<22;i++){const b=document.createElement('b'),a=Math.PI*(.08+.84*Math.random()),d=60+Math.random()*130;b.className='bit';b.style.cssText=`--c:var(${['--sand','--coral','--violet','--mint'][i%4]});--x:${Math.cos(a)*d-60}px;--y:${Math.sin(a)*d}px`;roll.append(b);b.onanimationend=()=>b.remove()}};
const show=()=>{const W=way.clientWidth;bar.style.transform=`scaleX(${x})`;roll.style.transform=`translateX(${x*W}px)`;disc.style.transform=`rotate(${x*W/11.5}rad)`;way.setAttribute('aria-valuenow',Math.round(goal()*100));stops.forEach(o=>o.e.classList.toggle('done',x>=o.p-.002))};
const tick=n=>{raf=0;const dt=Math.min(.032,(n-last)/1000||.016);last=n;const g=goal();if(slow){x=g;v=0}else{v+=((g-x)*150-v*17)*dt;x=Math.min(1,Math.max(0,x+v*dt))}show();
 if(g>.995&&x>.99&&!ended){ended=true;if(!slow)burst()}if(g<.9)ended=false;if(Math.abs(g-x)>.0004||Math.abs(v)>.002)raf=requestAnimationFrame(tick)};
const go=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}};
addEventListener('scroll',go,{passive:true});
new ResizeObserver(map).observe(document.body);addEventListener('resize',map);map();
}
// ---------- Projects rail ----------
const rail=$('rail'),go=d=>rail.scrollBy({left:d*(rail.firstElementChild.offsetWidth+24),behavior:'smooth'});
$('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);
rail.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();go(d)}};
// ---------- Pointer tilt, phones, counters ----------
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(!calm)document.querySelectorAll('.live').forEach(e=>{e.addEventListener('pointermove',v=>{if(v.pointerType=='touch')return;const b=e.getBoundingClientRect();e.style.setProperty('--ry',((v.clientX-b.left)/b.width-.5)*16+'deg');e.style.setProperty('--rx',(.5-(v.clientY-b.top)/b.height)*12+'deg')});e.addEventListener('pointerleave',()=>{e.style.removeProperty('--rx');e.style.removeProperty('--ry')})});
// ---------- Project tags: press one to keep the projects that share it ----------
{
const TAG=data.tags;
const cards=[...rail.children].map(el=>{const t=el.querySelector('.t');return{el,t,k:t.textContent.split(', ')}}),bar=$('picked');let on=null;
const say=k=>L=='es'&&TAG[k]?.es||k,many=k=>cards.filter(c=>c.k.includes(k)).length,hue=k=>'--'+(TAG[k]?.color||'violet');
cards.forEach(c=>{c.el.style.viewTransitionName=c.el.id;c.t.replaceChildren(...c.k.map(k=>{const b=document.createElement('button');b.className='tag';b.dataset.k=k;b.style.setProperty('--c',`var(${hue(k)})`);b.onclick=()=>pick(on==k?null:k);return b}))});
const text=()=>{rail.querySelectorAll('.tag').forEach(b=>{const n=many(b.dataset.k);b.textContent=say(b.dataset.k);if(n>1){const i=document.createElement('small');i.textContent=n;b.append(i)}b.setAttribute('aria-pressed',b.dataset.k==on)});
 bar.hidden=!on;bar.replaceChildren();if(!on)return;const n=many(on),t=document.createElement('b'),c=document.createElement('span');t.textContent=say(on);c.textContent=n+(L=='es'?(n>1?' proyectos':' proyecto'):(n>1?' projects':' project'));bar.append(t,c);
 const add=(x,f)=>{const b=document.createElement('button');b.textContent=x;b.onclick=f;bar.append(b)},key=on;if(window.hasTech?.(on))add(L=='es'?'Ver en el stack':'See it in the stack',()=>window.openTech(key));add(L=='es'?'Ver todos':'Show all',()=>pick(null))};
const apply=k=>{on=k;cards.forEach(c=>c.el.classList.toggle('off',!!k&&!c.k.includes(k)));text();rail.scrollTo({left:0,behavior:'instant'})};
const pick=k=>{if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches)document.startViewTransition(()=>apply(k));else apply(k)};
window.tagText=text;window.showAll=()=>on&&apply(null);text();
}
// ---------- Stack: every technology is a ball you can push, throw, filter and open ----------
{
const FROM=Object.fromEntries([...data.projects.map(p=>[p.id,'p-'+p.id]),...data.experience.map(j=>[j.id,'j-'+j.id])]);
const USE=Object.fromEntries(data.stack.flatMap(g=>g.items.map(i=>[en(i.name),i.usedIn||[]])));
const COL=['var(--sand)','var(--mint)','var(--coral)','#b3a6ff'],rows=[...$('stacklist').rows].slice(0,4),pool=$('pool'),tabs=$('tabs'),info=$('info');
const names=r=>[...r.cells[1].children].map(i=>i.textContent);
const B=[];rows.forEach((r,g)=>{const td=r.cells[1],en=(td.dataset.en||names(r).join(', ')).split(', ');en.forEach((key,k)=>{const el=document.createElement('button');el.style.setProperty('--c',COL[g]);pool.append(el);B.push({el,g,k,key,use:USE[key]||[],x:0,y:0,u:0,v:0,r:40,s:1})})});
let cat=-1,sel=null,W=0,H=0,grab=null,seen=false,raf=0,last=0,mx=-999,my=-999,t=0;const quiet=calm;
const T=(en,es)=>L=='es'?es:en;
const showInfo=()=>{info.replaceChildren();const add=(tag,x,h)=>{const e=document.createElement(tag);e.textContent=x;if(h)e.href='#'+h;info.append(e);return e};
 const b=sel;info.style.setProperty('--c',COL[b.g]);add('small',rows[b.g].cells[0].textContent);add('h3',b.el.textContent);if(b.use.length){add('p',T('Used in','Lo he usado en'));b.use.forEach(u=>{const h=FROM[u];add('a',$(h).querySelector('h3').textContent,h).onclick=()=>window.showAll?.()})}else{const same=B.filter(o=>o.g==b.g&&o!=b&&o.use.length).slice(0,4);add('p',T('In the same group','Del mismo grupo'));same.forEach(o=>{const a=add('a',o.el.textContent,'stack');a.onclick=e=>{e.preventDefault();pickB(o)}})}};
const pickB=b=>{sel=b;B.forEach(o=>o.el.setAttribute('aria-pressed',o==b));showInfo()};
const label=()=>{B.forEach(b=>{b.el.textContent=names(rows[b.g])[b.k]});const n=[T('All','Todo'),...rows.map(r=>r.cells[0].textContent)];[...tabs.children].forEach((b,i)=>b.textContent=n[i])};
const ruler=document.createElement('canvas').getContext('2d');
const size=()=>{W=pool.clientWidth;H=pool.clientHeight;if(!W)return;const k=W<520?.8:1;B.forEach(b=>{const f=W<520?13:14;ruler.font=`600 ${f}px Montserrat`;const w=Math.max(...b.el.textContent.split(' ').map(x=>ruler.measureText(x).width));b.el.style.fontSize=f+'px';b.r=Math.max(w/2+9,(32+Math.min(b.use.length,8)*3.4)*k);b.el.style.width=b.el.style.height=b.r*2+'px'})};
const home=b=>{const wide=W>620;if(cat<0)return wide?[W*(.17+.22*b.g),H*(b.g%2?.6:.42)]:[W*(b.g%2?.7:.3),H*(b.g<2?.27:.73)];return b.g==cat?[W/2,H*.46]:[W*(.1+.8*((b.k*.37+b.g*.21)%1)),H]};
const step=dt=>{t+=dt;B.forEach((b,i)=>{const on=cat<0||b.g==cat,S=cat<0?1:on?(W<520?1.12:1.3):.5;b.s+=(S-b.s)*Math.min(1,dt*6);const [hx,hy]=home(b);if(b!==grab?.b){b.u+=(hx-b.x)*(cat<0?1.5:on?2.6:4)*dt;b.v+=(hy-b.y)*(cat<0?2:on?2.6:4)*dt;if(!quiet&&!document.documentElement.classList.contains('calm')){b.u+=Math.sin(t*.7+i*2.1)*16*dt;b.v+=Math.cos(t*.6+i*1.7)*16*dt}
  if(!grab){const dx=b.x-mx,dy=b.y-my,d=Math.hypot(dx,dy),m=b.r*b.s+34;if(d<m&&d>b.r*b.s*.9){b.u+=dx/d*(m-d)*26*dt;b.v+=dy/d*(m-d)*26*dt}}
  const f=Math.exp(-dt*2.6);b.u*=f;b.v*=f;b.x+=b.u*dt;b.y+=b.v*dt}});
 for(let n=0;n<3;n++)for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j],dx=b.x-a.x||.01,dy=b.y-a.y||.01,d=Math.hypot(dx,dy),m=a.r*a.s+b.r*b.s+3;if(d<m&&(cat<0||(a.g==cat)==(b.g==cat))){const X=dx/d,Y=dy/d,o=(m-d)/2,ga=grab?.b===a,gb=grab?.b===b,rv=(b.u-a.u)*X+(b.v-a.v)*Y;if(!ga){a.x-=X*o*(gb?2:1);a.y-=Y*o*(gb?2:1)}if(!gb){b.x+=X*o*(ga?2:1);b.y+=Y*o*(ga?2:1)}if(rv<0&&!n){a.u+=X*rv*.7;a.v+=Y*rv*.7;b.u-=X*rv*.7;b.v-=Y*rv*.7}}}
 B.forEach(b=>{const q=b.r*b.s,low=cat<0?H-q:b.g==cat?H-q-(W<520?110:70):H-q;if(b.x<q){b.x=q;b.u=Math.abs(b.u)*.6}if(b.x>W-q){b.x=W-q;b.u=-Math.abs(b.u)*.6}if(b.y<q){b.y=q;b.v=Math.abs(b.v)*.6}if(b.y>low){b.y=low;b.v=-Math.abs(b.v)*.6}})};
const paint=()=>B.forEach(b=>{b.el.style.transform=`translate(${(b.x-b.r).toFixed(1)}px,${(b.y-b.r).toFixed(1)}px) scale(${b.s.toFixed(3)})`});
const loop=n=>{raf=0;const dt=Math.min(.033,(n-last)/1000||0);last=n;step(dt);paint();if(seen&&!quiet)raf=requestAnimationFrame(loop)};
const wake=()=>{if(quiet){for(let i=0;i<400;i++)step(.016);paint()}else if(!raf&&seen){last=performance.now();raf=requestAnimationFrame(loop)}};
const place=()=>{size();B.forEach((b,i)=>{const h=home(b);b.x=h[0]+Math.cos(i*2.4)*90;b.y=h[1]+Math.sin(i*2.4)*110;b.u=b.v=0});for(let i=0;i<200;i++)step(.016);paint()};
const view=i=>{[...tabs.children].forEach((b,k)=>b.setAttribute('aria-pressed',k==i));$('stacklist').classList.add('bubbles');cat=i-1;B.forEach(b=>b.el.classList.toggle('dim',cat>=0&&b.g!=cat));if(cat>=0&&sel.g!=cat)pickB(B.filter(b=>b.g==cat).sort((a,b)=>b.use.length-a.use.length)[0]);wake()};
for(let i=0;i<5;i++){const b=document.createElement('button');if(i)b.style.setProperty('--c',COL[i-1]);b.onclick=()=>view(i);tabs.append(b)}
B.forEach(b=>{b.el.onclick=()=>{if(!b.far||b.far<7)pickB(b);b.far=0};b.el.onpointerdown=e=>{const q=pool.getBoundingClientRect();grab={b,ox:b.x-(e.clientX-q.left),oy:b.y-(e.clientY-q.top)};b.far=0;b.el.setPointerCapture(e.pointerId)};
 b.el.onpointermove=e=>{if(grab?.b!==b||quiet)return;const q=pool.getBoundingClientRect(),x=e.clientX-q.left+grab.ox,y=e.clientY-q.top+grab.oy;b.far+=Math.hypot(x-b.x,y-b.y);b.u=Math.max(-900,Math.min(900,(x-b.x)*38));b.v=Math.max(-900,Math.min(900,(y-b.y)*38));b.x=x;b.y=y};b.el.onpointerup=b.el.onpointercancel=()=>{grab=null}});
pool.addEventListener('pointermove',e=>{if(e.pointerType=='touch')return;const q=pool.getBoundingClientRect();mx=e.clientX-q.left;my=e.clientY-q.top});pool.addEventListener('pointerleave',()=>mx=my=-999);
const ALIAS={Fourier:'Fourier analysis'},find=k=>B.find(b=>b.key==(ALIAS[k]||k));window.hasTech=k=>!!find(k);window.openTech=k=>{const b=find(k);view(0);pickB(b);$('stack').scrollIntoView();b.u=260;b.v=-420;wake()};
window.stackText=()=>{label();size();if(sel)showInfo();if(quiet)wake()};
document.documentElement.classList.add('js');$('lab2').hidden=false;label();pickB(B.find(b=>b.key=='Python'));place();view(0);
let pw=W;new ResizeObserver(()=>{if(pool.clientWidth&&pool.clientWidth!=pw){pw=pool.clientWidth;place()}}).observe(pool);document.fonts?.ready.then(size);
new IntersectionObserver(e=>{seen=e[0].isIntersecting;wake()}).observe(pool);
}
}
