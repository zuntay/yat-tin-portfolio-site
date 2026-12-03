import { keywordPull, keywordMotionAllowed, keywordScrollProgress, keywordDrift, nearestKeywordIndices } from '../lib/hero-ink';
const host=document.querySelector<HTMLElement>('[data-hero-fabric]');
if(host) initialise(host);
function initialise(host:HTMLElement){
 const root=document.documentElement;
 const settings: {radius:number;minimumAttracted?:number;edgePull?:number;attractionRadius?:number;idleAmplitude?:number;maxDisplacement:number;motion:string;scrollDuration:number;keywords:Record<string,string[]>}=JSON.parse(host.dataset.keywordSettings || '{}');
 const colors:Record<string,string>=JSON.parse(host.dataset.categoryColors || '{}');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const animate=()=>keywordMotionAllowed(settings.motion || 'system',reduced.matches);
 let scrollFrame=0;
 const stopScroll=()=>{cancelAnimationFrame(scrollFrame);scrollFrame=0;};
 function scrollToProject(target:HTMLElement){
  stopScroll();
  const from=window.scrollY,header=parseFloat(getComputedStyle(root).getPropertyValue('--header-height')) || 0;
  const to=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,target.getBoundingClientRect().top+from-header-28));
  if(!animate()){window.scrollTo({top:to,behavior:'instant'});return;}
  const start=performance.now();
  function step(now:number){const elapsed=now-start;window.scrollTo({top:from+(to-from)*keywordScrollProgress(elapsed,settings.scrollDuration),behavior:'instant'});scrollFrame=elapsed<settings.scrollDuration?requestAnimationFrame(step):0;}
  scrollFrame=requestAnimationFrame(step);
 }
 for(const type of ['wheel','touchstart','keydown','pointerdown'])window.addEventListener(type,stopScroll,{passive:true});
 const items=[...host.querySelectorAll<HTMLElement>('[data-ink-keep]:not([data-ink-always])')].flatMap(el=>{
  const palette=settings.keywords[el.textContent || '']?.map(id=>colors[id]).filter(Boolean);
  if(!palette?.length)return [];
  el.classList.add('hero-keyword');el.style.setProperty('--keyword-a',palette[0]);el.style.setProperty('--keyword-b',palette[palette.length-1]);
  return [{el,x:0,y:0,power:0}];
 });
 let pointer:{x:number;y:number}|null=null,frame=0,last=0,dragging=false,inView=true;
 let down:{x:number;y:number}|null=null,dragged=false,navigationTimer:ReturnType<typeof setTimeout>|undefined;
 const active=()=>!root.classList.contains('home-entrance');
 const selected=()=>{const s=getSelection();return !!s&&!s.isCollapsed;};
 function schedule(){if(!frame && inView && !document.hidden)frame=requestAnimationFrame(draw);}
 function draw(now:number){
  frame=0;if(dragging||selected())return;
  const blend=1-Math.exp(-Math.min(50,last?now-last:16)/85);last=now;
  let moving=false;
  const nearestItems=nearestKeywordIndices(items.map(item=>{
   if(!pointer)return Infinity;
   return Math.min(...[...item.el.getClientRects()].map(rect=>Math.hypot(pointer!.x-Math.max(rect.left-item.x,Math.min(pointer!.x,rect.right-item.x)),pointer!.y-Math.max(rect.top-item.y,Math.min(pointer!.y,rect.bottom-item.y)))));
  }),settings.minimumAttracted ?? 2);
  for(const [index,item] of items.entries()){
   let target={strength:0,x:0,y:0},nearest=Infinity;
   if(pointer)for(const rect of item.el.getClientRects()){
    const left=rect.left-item.x,top=rect.top-item.y;
    const dx=pointer.x-Math.max(left,Math.min(pointer.x,left+rect.width));
    const dy=pointer.y-Math.max(top,Math.min(pointer.y,top+rect.height));
    const distance=Math.hypot(dx,dy);
    if(distance<nearest){nearest=distance;target=keywordPull(dx,dy,settings.radius,settings.maxDisplacement);
     const cx=pointer.x-(left+rect.width/2),cy=pointer.y-(top+rect.height/2),length=Math.max(1,Math.hypot(cx,cy));
     const pull=Math.max(nearestItems.has(index)?(settings.edgePull ?? .2):0,Math.pow(Math.max(0,1-distance/(settings.attractionRadius || settings.radius)),3));
     target.x=cx/length*settings.maxDisplacement*pull;target.y=cy/length*settings.maxDisplacement*pull;}
   }
   const drift=keywordDrift(now/1000,index,settings.idleAmplitude || 0);target.x+=drift.x;target.y+=drift.y;
   const total=Math.max(1,Math.hypot(target.x,target.y)/settings.maxDisplacement);target.x/=total;target.y/=total;
   if(item.el.matches(':focus-visible')&&!pointer)target={strength:1,x:0,y:0};
   if(!animate()){target.x=0;target.y=0;}
   item.x+=(target.x-item.x)*blend;item.y+=(target.y-item.y)*blend;item.power+=(target.strength-item.power)*blend;if(Math.abs(item.power-target.strength)<.001)item.power=target.strength;
   if(Math.abs(item.x-target.x)+Math.abs(item.y-target.y)+Math.abs(item.power-target.strength)>.005)moving=true;
   item.el.style.setProperty('--keyword-x',`${item.x}px`);item.el.style.setProperty('--keyword-y',`${item.y}px`);item.el.style.setProperty('--keyword-power',String(item.power));
  }
  if(moving || (animate() && (settings.idleAmplitude || 0)>0))schedule();else last=0;
 }
 window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!dragging&&!selected()){pointer={x:e.clientX,y:e.clientY};schedule();}},{passive:true});
 document.addEventListener('mouseleave',()=>{pointer=null;schedule();});
 window.addEventListener('blur',()=>{pointer=null;schedule();});
 host.addEventListener('pointerdown',e=>{dragging=true;down={x:e.clientX,y:e.clientY};dragged=false;clearTimeout(navigationTimer);cancelAnimationFrame(frame);frame=0;});
 window.addEventListener('pointermove',e=>{if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>4)dragged=true;},{passive:true});
 window.addEventListener('pointerup',()=>{dragging=false;down=null;pointer=null;schedule();});
 window.addEventListener('pointercancel',()=>{dragging=false;down=null;pointer=null;schedule();});
 document.addEventListener('selectionchange',()=>{if(selected()){cancelAnimationFrame(frame);frame=0;}else schedule();});
 window.addEventListener('scroll',()=>{schedule();},{passive:true});
 window.addEventListener('resize',()=>{pointer=null;schedule();});
 reduced.addEventListener('change',()=>{pointer=null;schedule();});
 document.addEventListener('visibilitychange',()=>{pointer=null;if(document.hidden){cancelAnimationFrame(frame);frame=0;}else schedule();});
 window.addEventListener('pagehide',()=>{stopScroll();clearTimeout(navigationTimer);cancelAnimationFrame(frame);frame=0;});
 window.addEventListener('pageshow',()=>{pointer=null;schedule();});
 host.addEventListener('focusin',()=>schedule());host.addEventListener('focusout',()=>{pointer=null;schedule();});
 host.addEventListener('dragstart',e=>{if((e.target as HTMLElement).closest('[data-keyword-target]'))e.preventDefault();});
 host.addEventListener('click',e=>{
  const link=(e.target as HTMLElement).closest<HTMLAnchorElement>('[data-keyword-target]');if(!link)return;
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();clearTimeout(navigationTimer);
  if(!active()||selected()||dragged||e.detail>1)return;
  const navigate=()=>{
   if(!active()||selected())return;
   const target=document.getElementById(link.dataset.keywordTarget!);if(!target)return;
   const url=new URL(location.href);url.searchParams.delete('category');url.hash=target.id;history.pushState(null,'',url);
   window.dispatchEvent(new Event('hero:show-projects'));
   scrollToProject(target);
   if(e.detail===0)target.querySelector<HTMLAnchorElement>('.card-heading a')?.focus({preventScroll:true});
  };
  if(e.detail===0)navigate();else navigationTimer=setTimeout(navigate,260);
 });
 const observer=new MutationObserver(()=>{if(active()){host.dispatchEvent(new Event('hero:interactive'));schedule();}});
 observer.observe(root,{attributes:true,attributeFilter:['class']});
 if(typeof IntersectionObserver!=='undefined')new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;if(!inView){cancelAnimationFrame(frame);frame=0;last=0;}else schedule();}).observe(host);
 schedule();
}
