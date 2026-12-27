import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
const library=stripTypeScriptTypes(fs.readFileSync('src/lib/motion.ts','utf8'));
const motion=await import(`data:text/javascript;base64,${Buffer.from(library).toString('base64')}`);
const source=stripTypeScriptTypes(fs.readFileSync('src/scripts/flower.ts','utf8')).replace(/^import .*?;\n/,'');
function setup({reduced=false,project=true,mode='system'}={}) {
 const events={},buttonEvents={},frames=new Map(),timers=new Map(),navigations=[],animations=[];let serial=0;
 const petal={style:{}},button={dataset:{motion:mode,destinations:'["/","/bio/","/projects/rooted/"]'},querySelectorAll:()=>[petal],addEventListener:(n,fn)=>buttonEvents[n]=fn};
 const main={animate:(keyframes,options)=>{const item={keyframes,options,cancelled:false,cancel(){this.cancelled=true;}};animations.push(item);return item;},addEventListener:()=>{}};
 const preference={matches:reduced,addEventListener:(_n,fn)=>events.preference=fn};
 const window={scrollY:0,matchMedia:()=>preference,location:{pathname:project?'/projects/rooted/':'/',assign:p=>navigations.push(p)},requestAnimationFrame:fn=>{const id=++serial;frames.set(id,fn);return id;},cancelAnimationFrame:id=>frames.delete(id),setTimeout:(fn,delay)=>{const id=++serial;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),addEventListener:(n,fn)=>events[n]=fn};
 vm.runInNewContext(source,{...motion,window,location:window.location,performance:{now:()=>0},document:{body:{dataset:{project:String(project)}},querySelector:s=>s==='[data-flower]'?button:main,documentElement:{classList:{remove:()=>{}}}}});
 return {petal,frames,timers,navigations,animations,click:buttonEvents.click,events,window,step(now){const queued=[...frames.values()];frames.clear();queued.forEach(fn=>fn(now));}};
}
test('project content reveals immediately while the petal continues spinning',()=>{
 const state=setup();assert.equal(state.animations.length,1);
 assert.equal(state.animations[0].options.delay ?? 0,0);assert.equal(state.animations[0].options.duration,720);
 state.step(0);state.step(1800);const halfway=state.petal.style.transform;assert.notEqual(halfway,'rotate(0.00deg)');
 state.step(3600);assert.equal(state.frames.size,0);assert.equal(state.petal.style.transform,'rotate(1080.00deg)');
 state.events.pagehide();assert.equal(state.animations[0].cancelled,true);
});
test('repeated flower clicks leave one navigation and reduced motion skips delay',()=>{
 const state=setup({project:false});state.click();state.click();assert.equal(state.timers.size,1);
 const timer=[...state.timers.values()][0];assert.equal(timer.delay,420);timer.fn();assert.equal(state.navigations.length,1);assert.notEqual(state.navigations[0],'/');
 const reduced=setup({reduced:true});assert.equal(reduced.frames.size,0);assert.equal(reduced.animations.length,0);reduced.click();assert.equal(reduced.timers.size,0);assert.equal(reduced.navigations.length,1);
});
test('enabled flower motion responds to scroll and clicks even with system reduction',()=>{
 const state=setup({project:false,reduced:true,mode:'enabled'});
 state.window.scrollY=500;state.events.scroll();state.step(0);
 assert.equal(state.petal.style.transform,'rotate(250.00deg)');
 state.click();state.step(180);assert.notEqual(state.petal.style.transform,'rotate(250.00deg)');
 assert.equal(state.timers.size,1);assert.equal([...state.timers.values()][0].delay,420);
});

test('independent entrance spins overlap without replacing the six-second first track',()=>{
 const state=setup({project:false});
 state.events['flower:spin']({detail:{id:'first',startTime:0,duration:6000,speedRamp:800}});state.step(5900);
 state.events['flower:spin']({detail:{id:'second',startTime:5900,duration:1600}});state.step(6000);
 assert.equal(state.frames.size,1);state.step(7500);assert.equal(state.frames.size,0);assert.equal(state.petal.style.transform,'rotate(6720.00deg)');
});

test('automatic spins share peak speed and the first spin ramps speed without changing opacity',()=>{
 const {spinAngle,flowerMotion}=motion;
 const velocity=(time,duration,ramp)=>(spinAngle(time+.01,duration,ramp)-spinAngle(time,duration,ramp))*100000;
 assert.ok(Math.abs(velocity(3000,6000,800)-flowerMotion.peakDegreesPerSecond)<.01);
 for(const duration of [1600,3600])assert.ok(Math.abs(velocity(0,duration)-flowerMotion.peakDegreesPerSecond)<.1);
 assert.ok(velocity(100,6000,800)<velocity(700,6000,800));
 assert.ok(velocity(5300,6000,800)>velocity(5900,6000,800));
});

test('deck scroll rotates the flower in both directions without native page movement', () => {
  const state = setup({project:false});
  state.events['home:deck-scroll']({detail:90});
  state.step(16);
  assert.equal(state.petal.style.transform, 'rotate(45.00deg)');
  state.events['home:deck-scroll']({detail:-90});
  state.step(32);
  assert.equal(state.petal.style.transform, 'rotate(0.00deg)');
});
