import { entranceAt, keywordFillPercent, entranceTiming as timing } from '../lib/entrance';
import type { HeroFabricRaster } from './hero-fabric';
const root=document.documentElement;
const host=document.querySelector<HTMLElement>('[data-hero-fabric]');
const hero=document.querySelector<HTMLElement>('.home-hero');
const work=document.querySelector<HTMLElement>('#work');
if(root.classList.contains('home-entrance') && host && hero && work) initialise(host,work);
function initialise(host:HTMLElement,work:HTMLElement){
  const keywords=[...host.querySelectorAll<HTMLElement>('[data-keyword-target]')];
  host.dataset.inkFill='0';host.dataset.inkDust='0';
  let raster:HeroFabricRaster|undefined,frame=0,started=false,ended=false,first=false,second=false,scrollFrom=0,scrollTo=0;
  const flower=document.querySelector<HTMLElement>('[data-flower]');
  const originalScroll=document.documentElement.style.scrollBehavior;
  const dust=document.createElement('canvas');dust.className='entrance-dust';dust.setAttribute('aria-hidden','true');
  const context=dust.getContext('2d');
  let particles:{x:number;y:number;seed:number}[]=[];
  function finish(){
    if(ended)return;ended=true;cancelAnimationFrame(frame);clearTimeout(failSafe);
    root.classList.remove('home-entrance');root.style.removeProperty('--intro-drain');root.style.removeProperty('--intro-drain-shape');
    document.documentElement.style.scrollBehavior=originalScroll;work.style.removeProperty('opacity');host.style.removeProperty('--intro-prose-opacity');
    host.dataset.inkFill='1';host.dataset.inkDust='1';dust.remove();
    host.dataset.wave='0';host.dispatchEvent(new Event('hero:interactive'));
    for(const event of ['wheel','touchmove','click','pointerdown'])window.removeEventListener(event,block,true);
    window.removeEventListener('keydown',blockKeys,true);window.removeEventListener('pagehide',interrupt);
  }
  const interrupt=()=>finish();
  const block=(event:Event)=>{event.preventDefault();event.stopImmediatePropagation();};
  const blockKeys=(event:KeyboardEvent)=>{if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','PageDown','PageUp','Home','End','Space','Enter','Escape'].includes(event.code))block(event);};
  const failSafe=setTimeout(()=>finish(),20000);
  for(const event of ['wheel','touchmove','click','pointerdown'])window.addEventListener(event,block,{passive:false,capture:true});
  window.addEventListener('keydown',blockKeys,true);window.addEventListener('pagehide',interrupt);
  function sample(data:HeroFabricRaster){
    const pixels=data.mask.getContext('2d')?.getImageData(0,0,data.mask.width,data.mask.height);if(!pixels)return;
    const points:typeof particles=[];const step=Math.max(1,Math.round(2*data.scale));
    for(let y=0;y<pixels.height;y+=step)for(let x=0;x<pixels.width;x+=step)if(pixels.data[(y*pixels.width+x)*4+3]>160)points.push({x:x/data.scale,y:y/data.scale,seed:((x*31+y*17)%997)/997});
    const skip=Math.max(1,Math.ceil(points.length/4200));particles=points.filter((_,i)=>i%skip===0);
  }
  host.addEventListener('hero:fabric-raster',event=>{
    raster=(event as CustomEvent<HeroFabricRaster>).detail;if(ended)return;sample(raster);
    if(!started){started=true;document.body.append(dust);frame=requestAnimationFrame(tick);}
  });
  function tick(now:number){
    if(ended || !raster)return;
    if(!first){if(flower?.dataset.ready!=='true'){frame=requestAnimationFrame(tick);return;}first=true;try{sessionStorage.setItem('portfolio-entrance-played','1');}catch{}window.dispatchEvent(new CustomEvent('flower:spin',{detail:{id:'entrance-first',startTime:0,duration:timing.firstSpinDuration*1000,speedRamp:timing.flowerSpeedRamp*1000}}));}
    const seconds=now/1000,state=entranceAt(seconds);
    root.style.setProperty('--intro-drain',`${state.drain*100}%`);
    const edge=Array.from({length:9},(_,i)=>`${i*12.5}% ${state.drain*110-5+Math.sin(seconds*3+i*.9)*2}%`).join(',');
    root.style.setProperty('--intro-drain-shape',`polygon(${edge},100% 100%,0 100%)`);host.dataset.inkFill=String(state.fill);host.dataset.inkDust=String(state.dust);
    for(const word of keywords){
      const paragraph=word.closest<HTMLElement>('h1,p');if(!paragraph)continue;
      const bounds=paragraph.getBoundingClientRect(),rect=word.getBoundingClientRect();
      const driftY=parseFloat(word.style.getPropertyValue('--keyword-y')) || 0;
      const front=state.fill<=0?-8:state.fill>=1?rect.height+8:state.fill*bounds.height-(rect.top-driftY-bounds.top);
      word.style.setProperty('--keyword-liquid-front',`${front}px`);
      word.style.setProperty('--keyword-fill',`${keywordFillPercent(state.fill,rect.top-driftY-bounds.top,rect.height,bounds.height)}%`);
    }
    if(seconds>=timing.secondSpin&&!second){second=true;window.dispatchEvent(new CustomEvent('flower:spin',{detail:{id:'entrance-second',startTime:timing.secondSpin*1000,duration:1600}}));scrollFrom=window.scrollY;scrollTo=work.getBoundingClientRect().top+scrollFrom-parseFloat(getComputedStyle(root).getPropertyValue('--header-height'))-24;root.style.scrollBehavior='auto';}
    host.dataset.wave=second&&state.scroll<1?'1':'0';
    if(second){const eased=.5-Math.cos(state.scroll*Math.PI)/2;window.scrollTo(0,scrollFrom+(scrollTo-scrollFrom)*eased);host.style.setProperty('--intro-prose-opacity',String(1-eased*.85));work.style.opacity=String(.25+eased*.75);}
    if(context && seconds>=timing.dust){
      const dpr=Math.min(devicePixelRatio||1,1.5);if(dust.width!==Math.round(innerWidth*dpr)||dust.height!==Math.round(innerHeight*dpr)){dust.width=Math.round(innerWidth*dpr);dust.height=Math.round(innerHeight*dpr);}
      context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,innerWidth,innerHeight);context.fillStyle='#000002';
      const box=host.getBoundingClientRect(),age=seconds-timing.dust;
      for(const particle of particles){const born=(1-particle.y/raster.height)*1.2,life=age-born;if(life<0)continue;
        context.globalAlpha=Math.max(0,1-life/2.8)*.85;
        const x=box.left+particle.x+Math.sin(life*2+particle.seed*8)*life*18;
        const y=box.top+particle.y-life*(innerHeight*.55+particle.seed*90)-life*life*35;
        context.fillRect(x,y,1+particle.seed,1+particle.seed);
      }context.globalAlpha=1;
    }
    if(state.done)finish();else frame=requestAnimationFrame(tick);
  }
}
