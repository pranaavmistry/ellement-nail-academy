// ECNA motion system. Three ideas run through the whole site:
//   paint: lines and paths are drawn left to right, like a brush stroke
//   tip:   signature photos open from a nail-tip arch
//   settle: things move to their new place and never flash or reload
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)];
const MO={micro:160,ui:280,reveal:560,story:880};
const EASE='cubic-bezier(.22,1,.36,1)',INOUT='cubic-bezier(.65,0,.2,1)';
const SPRING=CSS.supports('transition-timing-function','linear(0,1)')?'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)':EASE;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(hover: none)').matches,wait=ms=>new Promise(r=>setTimeout(r,ms));
const dur=ms=>still?0:ms;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));

let lenis=null;
if(!still){document.documentElement.classList.add('js');if(!touch)lenis=new Lenis({duration:1,easing:t=>1-(1-t)**3,autoRaf:true,allowNestedScroll:true});window.__lenis=lenis}
const toTop=(y=0,smooth)=>lenis?lenis.scrollTo(y,smooth?{}:{immediate:true,force:true}):scrollTo({top:y,behavior:smooth&&!still?'smooth':'instant'});
const settleScroll=()=>lenis?.resize();

/* One big moment at a time: looping strips hold still while a signature animation plays */
let busyT;function spotlight(ms=MO.story){document.documentElement.classList.add('busy');clearTimeout(busyT);busyT=setTimeout(()=>document.documentElement.classList.remove('busy'),ms)}

/* ---- reveals ---- */
const REV='[data-r],[data-h],[data-im],[data-n],[data-see],[data-ic],[data-draw]';
const show=x=>{x.classList.add('in');if(x.dataset.n)countUp(x);if(x.dataset.im==='tip')spotlight()};
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;seen.unobserve(e.target);const t=e.target;(t.classList.contains('row')?$$(REV,t):[t]).forEach(show)}),{rootMargin:'0px 0px -6% 0px',threshold:.01});
// Work out which line each word sits on, so headings rise line by line at any screen width
function lines(h){let top=null,l=-1,k=0;$$('.w',h).forEach(w=>{const t=w.offsetTop;if(top===null||Math.abs(t-top)>6){top=t;l++;k=0}w.style.setProperty('--l',l);w.style.setProperty('--k',k++)})}
function watch(root,instant){$$('[data-ic] .ic>*',root).forEach(p=>p.setAttribute('pathLength',1));const all=$$(REV,root);$$('[data-h]',root).forEach(lines);
 $$('[data-draw]',root).forEach(l=>[...l.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,7))));
 // Coming back to a page: whatever is on screen is simply there
 if(instant||still)all.forEach(e=>{if(still||e.getBoundingClientRect().top<innerHeight){e.classList.add('in','at')}});
 all.forEach(e=>{if(e.classList.contains('in'))return;if(e.closest('.row')&&!e.dataset.n)return;if(e.dataset.n)e.textContent='0'+e.dataset.s;seen.observe(e)});$$('.row',root).forEach(r=>seen.observe(r));
 requestAnimationFrame(()=>requestAnimationFrame(()=>$$('.at',root).forEach(e=>e.classList.remove('at'))))}
function tween(el,from,to,fmt,ms=900){cancelAnimationFrame(el._t);if(still){el.textContent=fmt(to);return}const t0=performance.now(),f=t=>{const p=Math.min(1,(t-t0)/ms),e=1-(1-p)**4;el.textContent=fmt(Math.round(from+(to-from)*Math.max(0,e)));if(p<1)el._t=requestAnimationFrame(f)};el._t=requestAnimationFrame(f)}
const countUp=e=>tween(e,0,+e.dataset.n,n=>n.toLocaleString('en-IN')+e.dataset.s);

/* ---- a marker that glides between items: menu underline, filter pill ---- */
function glide(box,mark,el,opt={}){if(!el){mark.style.opacity=0;return}const x=el.offsetLeft,w=el.offsetWidth,first=!mark._on;mark._on=1;mark.style.transition=first||opt.now||still?'none':`transform ${opt.ms||320}ms ${opt.ease||EASE},width ${opt.ms||320}ms ${opt.ease||EASE},opacity 160ms`;mark.style.width=w+'px';mark.style.transform=`translateX(${x}px)`;mark.style.opacity=1}
function pills(f){const m=document.createElement('span');m.className='pill';f.prepend(m);const set=now=>glide(f,m,$('[aria-pressed=true]',f),{now});set(true);const ro=new ResizeObserver(()=>set(true));ro.observe(f);cleanup.push(()=>ro.disconnect());
 f.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('button',f).forEach(x=>x.setAttribute('aria-pressed',x===b));set();b.scrollIntoView&&f.scrollWidth>f.clientWidth&&f.scrollTo({left:b.offsetLeft-f.clientWidth/2+b.offsetWidth/2,behavior:still?'auto':'smooth'})})}

/* ---- cards glide to their new place, leavers shrink away, and the page below closes the gap ---- */
function flip(list,items,test,after){const a=new Map(items.map(x=>[x,x.hidden?null:x.getBoundingClientRect()])),fol=[];let n=list;while(n&&n.id!=='main'){let s=n.nextElementSibling;while(s){fol.push(s);s=s.nextElementSibling}n=n.parentElement}
 const f0=new Map(fol.map(x=>[x,x.getBoundingClientRect().top])),lr=list.getBoundingClientRect();
 if(!still)items.forEach(x=>{const r=a.get(x);if(r&&!test(x)&&r.width&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight){const g=x.cloneNode(true);g.setAttribute('aria-hidden','true');g.inert=true;g.classList.add('ghost');g.style.cssText=`left:${r.left+scrollX}px;top:${r.top+scrollY}px;width:${r.width}px;height:${r.height}px`;document.body.append(g);g.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.94)'}],{duration:190,easing:'ease-out',fill:'forwards'}).onfinish=()=>g.remove();setTimeout(()=>g.remove(),400)}});
 items.forEach(x=>{x.hidden=!test(x);x.classList.add('in');$$(REV,x).forEach(show)});after?.();
 if(!still){let k=0;items.forEach(x=>{if(x.hidden)return;const o=a.get(x),m=x.getBoundingClientRect(),keep=x.style.transition;x.style.transition='none';const an=o?x.animate([{transform:`translate(${o.left-m.left}px,${o.top-m.top}px)`},{transform:'none'}],{duration:480,easing:EASE}):x.animate([{opacity:0,transform:'translateY(18px) scale(.97)'},{opacity:1,transform:'none'}],{duration:380,delay:60+40*k++,easing:EASE,fill:'backwards'});an.onfinish=()=>x.style.transition=keep});
  fol.forEach(x=>{const dy=f0.get(x)-x.getBoundingClientRect().top;if(Math.abs(dy)>2&&f0.get(x)<innerHeight+Math.abs(dy))x.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:480,easing:EASE})})}
 settleScroll()}
// Swap what is inside a panel while its height follows smoothly
function swap(box,html,dir=0){const h=box.offsetHeight,old=box.firstElementChild,nw=old.cloneNode(false);nw.innerHTML=html;if(still){old.replaceWith(nw);return nw}
 old.after(nw);old.style.cssText='position:absolute;inset:0 0 auto';old.inert=true;const nh=nw.offsetHeight;
 old.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateY(${-10}px)`}],{duration:140,fill:'forwards'}).onfinish=()=>old.remove();setTimeout(()=>old.remove(),300);
 nw.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:320,delay:90,easing:EASE,fill:'backwards'});
 if(Math.abs(nh-h)>1)box.animate([{height:h+'px'},{height:nh+'px'}],{duration:340,easing:EASE}).onfinish=settleScroll;return nw}

/* ---- the diploma path: painted by scroll, or up to the level you click ---- */
function runTrack(t){const li=$$('.tl',t),nd=$$('.node',t),A=$('.a',t),B=$('.p',t),svg=$('svg',t);let at=[],len=1,cur=still?1e6:0,goal=0,focus=-1,raf=0,vert=false;
 const lay=()=>{const b=t.getBoundingClientRect(),p=nd.map(n=>{const r=n.getBoundingClientRect();return[r.left-b.left+r.width/2,r.top-b.top+r.height/2]});vert=Math.abs(p[1][0]-p[0][0])<20;svg.setAttribute('viewBox',`0 0 ${b.width} ${b.height}`);
  let dd=`M${p[0]}`;at=[0];for(let i=1;i<4;i++){const [x,y]=p[i-1],[X,Y]=p[i];if(vert||Math.abs(y-Y)<2)dd+=`L${X} ${Y}`;else{const m=X-nd[i].offsetWidth/2-18,r=Math.min(12,(y-Y)/2);dd+=`L${m-r} ${y}Q${m} ${y} ${m} ${y-r}L${m} ${Y+r}Q${m} ${Y} ${m+r} ${Y}L${X} ${Y}`}A.setAttribute('d',dd);at[i]=A.getTotalLength()}
  B.setAttribute('d',dd);len=at[3]||1;B.style.strokeDasharray=len;aim()};
 const paint=()=>{B.style.strokeDashoffset=Math.max(0,len-cur);li.forEach((l,i)=>{const on=cur>=at[i]-6;nd[i].classList.toggle('on',on);if(on&&(focus<0||still))l.classList.add('on')})};
 const step=()=>{const df=goal-cur;if(Math.abs(df)<.6){cur=goal;paint();raf=0;return}cur+=df*(focus>=0?.16:.11);paint();raf=requestAnimationFrame(step)};
 const aim=()=>{const r=t.getBoundingClientRect(),v=innerHeight,q=vert?(v*.68-r.top)/(r.height*.86):(v*.8-r.top)/(v*.5);goal=focus>=0?at[focus]:clamp(q)*len;const sc=clamp(q)*len;if(focus>=0)li.forEach((l,i)=>{if(sc>=at[i]-6)l.classList.add('on')});if(still){cur=goal=len;paint();li.forEach(l=>l.classList.add('on'))}else if(!raf)raf=requestAnimationFrame(step)};
 const pick=i=>{focus=i;t.classList.toggle('pick',i>=0);li.forEach((l,k)=>{l.classList.toggle('dim',i>=0&&k!==i);l.classList.toggle('sel',k===i);if(i>=0&&k<=i)l.classList.add('on')});nd.forEach((n,k)=>n.setAttribute('aria-pressed',k===i));aim()};
 nd.forEach((n,i)=>{n.onclick=()=>pick(focus===i&&t.dataset.lock==i?(delete t.dataset.lock,-1):(t.dataset.lock=i,i))});
 const out=e=>{if(t.dataset.lock&&!e.target.closest('.track')){delete t.dataset.lock;pick(-1)}};document.addEventListener('click',out);
 const ro=new ResizeObserver(lay);ro.observe(t);lay();paint();scrollers.push(aim);cleanup.push(()=>{ro.disconnect();document.removeEventListener('click',out);cancelAnimationFrame(raf)})}

/* ---- benefits: one calm step at a time, endless, and it waits while you use it ---- */
function runBen(b){const v=$('.bv',b),ul=$('ul',b),it=$$('li',ul),n=it.length/3,pb=$('[data-bp]',b);if(still){pb.hidden=true;return}let i=n,x=0,off=false,hold=0,timer=0,vis=true,anim=null;
 const pos=k=>{const e=it[k];return v.clientWidth/2-e.offsetLeft-e.offsetWidth/2},put=y=>{x=y;ul.style.transform=`translate3d(${y}px,0,0)`},mark=()=>it.forEach((e,k)=>e.classList.toggle('c',k%n===i%n));
 const wrapIt=()=>{if(i>=2*n)i-=n;else if(i<n)i+=n;put(pos(i))};
 const to=(k,ms=1000,ease=INOUT)=>{anim?.cancel();const from=x;i=k;const y=pos(k);put(y);mark();anim=ul.animate([{transform:`translate3d(${from}px,0,0)`},{transform:`translate3d(${y}px,0,0)`}],{duration:ms,easing:ease});anim.onfinish=wrapIt};
 const tick=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!off&&!hold&&vis&&!document.hidden&&!document.documentElement.classList.contains('busy'))to(i+1);tick()},3400)};
 let rs=0;const pause=()=>{hold=1;clearTimeout(rs)},resume=()=>{clearTimeout(rs);rs=setTimeout(()=>{hold=0;tick()},1800)};
 b.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&pause());b.addEventListener('pointerleave',resume);b.addEventListener('focusin',pause);b.addEventListener('focusout',resume);
 let d=0,sx=0,x0=0,lx=0,vx=0;v.addEventListener('pointerdown',e=>{if(e.button)return;pause();d=1;sx=lx=e.clientX;const m=new DOMMatrix(getComputedStyle(ul).transform).m41;anim?.cancel();x0=m;put(m)});
 const mv=e=>{if(!d)return;vx=e.clientX-lx;lx=e.clientX;if(Math.abs(e.clientX-sx)>5)v.classList.add('drag');put(x0+e.clientX-sx)},up=()=>{if(!d)return;d=0;v.classList.remove('drag');const aim=x+vx*8;let best=i,bd=1e9;it.forEach((e,k)=>{const q=Math.abs(pos(k)-aim);if(q<bd){bd=q;best=k}});to(best,520,EASE);resume()};
 addEventListener('pointermove',mv,{passive:true});addEventListener('pointerup',up);addEventListener('pointercancel',up);
 pb.onclick=()=>{off=!off;pb.setAttribute('aria-label',off?'Play':'Pause');pb.innerHTML=ic(off?'play':'pause','s')};
 const io=new IntersectionObserver(e=>vis=e[0].isIntersecting);io.observe(b);const ro=new ResizeObserver(()=>{anim?.cancel();put(pos(i))});ro.observe(v);mark();tick();
 cleanup.push(()=>{clearTimeout(timer);clearTimeout(rs);io.disconnect();ro.disconnect();removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)})}

/* ---- shared photo: the card photo itself travels into the next page ---- */
function flyer(im,r){const f=document.createElement('div'),g=im.cloneNode();f.className='fly';g.removeAttribute('loading');g.style.cssText=`object-position:${getComputedStyle(im).objectPosition}`;f.append(g);document.body.append(f);place(f,r);return f}
const place=(f,r)=>f.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
// Grow from one box to the other with transform and clip-path only, so the photo never stretches
function fly(f,a,b,ra,rb,ms=620){const im=$('img',f),iw=im.naturalWidth||4,ih=im.naturalHeight||3,ka=Math.max(a.width/iw,a.height/ih),kb=Math.max(b.width/iw,b.height/ih),s=Math.max(ka/kb,a.width/b.width,a.height/b.height),dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2,cx=Math.max(0,(b.width-a.width/s)/2),cy=Math.max(0,(b.height-a.height/s)/2);place(f,b);
 return f.animate([{transform:`translate(${dx}px,${dy}px) scale(${s})`,clipPath:`inset(${cy}px ${cx}px round ${ra/s}px)`},{transform:'none',clipPath:`inset(0px 0px round ${rb}px)`}],{duration:ms,easing:INOUT,fill:'both'}).finished}

/* ---- gentle pull towards the cursor for the main buttons, desktop only ---- */
if(!still&&!touch){document.addEventListener('pointermove',e=>{const b=e.target.closest?.('.btn.berry,.btn.white,.btn:not(.line,.pale),.hcard .go');if(!b||e.pointerType!=='mouse')return;const r=b.getBoundingClientRect();b.style.translate=`${((e.clientX-r.left)/r.width*2-1)*4}px ${((e.clientY-r.top)/r.height*2-1)*3}px`},{passive:true});document.addEventListener('pointerout',e=>{const b=e.target.closest?.('.btn');if(b&&!b.contains(e.relatedTarget))b.style.translate=''},{passive:true})}
