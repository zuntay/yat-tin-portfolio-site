import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=stripTypeScriptTypes(fs.readFileSync('src/lib/hero-ink.ts','utf8'));
const {inkRanges,inInkRange,inkSegments}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const {home}=JSON.parse(fs.readFileSync('content/site.json','utf8'));
test('hero retains every requested phrase while Tin Lee is always inked',()=>{
 const text=[home.headline,home.introduction,home.supporting].join('\n');
 assert.match(home.headline,/I’m Tin Lee,/);assert.doesNotMatch(home.headline,/Yat Tin/);
 for(const phrase of [...home.inkRetention.always,...home.inkRetention.afterDust]){
  const ranges=inkRanges(text,[phrase]);assert.equal(ranges.length,1,phrase);
  const start=text.indexOf(phrase);assert.ok(inInkRange(start,ranges));assert.ok(inInkRange(start+phrase.length-1,ranges));assert.equal(inInkRange(start+phrase.length,ranges),false);
 }
 assert.deepEqual(inkRanges('design team, design team',['design team','']),[[0,11],[13,24]]);
 assert.equal(inInkRange(text.indexOf('prototyping'),inkRanges(text,home.inkRetention.afterDust)),false);
});

test('legacy ink segmentation preserves the full text and name',()=>{
 for(const text of [home.headline,home.introduction,home.supporting]){
  const pieces=inkSegments(text,home.inkRetention);assert.equal(pieces.map(p=>p.text).join(''),text);
  assert.ok(pieces.filter(p=>p.always).every(p=>p.retained));
 }
 assert.equal(inkSegments(home.headline,home.inkRetention).find(p=>p.always).text,'Tin Lee');
});

test('keyword attraction fades with distance and never exceeds its displacement limit',async()=>{
 const {keywordPull}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 assert.equal(keywordPull(151,0,150,5).strength,0);
 assert.equal(keywordPull(0,0,150,5).strength,1);
 assert.ok(keywordPull(20,0,150,5).strength>keywordPull(90,0,150,5).strength);
 for(let x=-200;x<=200;x+=10)for(let y=-200;y<=200;y+=10){
  const pull=keywordPull(x,y,150,5);assert.ok(Math.hypot(pull.x,pull.y)<=5+1e-9);assert.ok(pull.x*x>=0&&pull.y*y>=0);
 }
});

test('requested keyword motion overrides system reduction and auto-scroll progresses gradually',async()=>{
 const {keywordMotionAllowed,keywordScrollProgress}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 assert.equal(keywordMotionAllowed('enabled',true),true);assert.equal(keywordMotionAllowed('system',true),false);assert.equal(keywordMotionAllowed('off',false),false);
 assert.equal(keywordScrollProgress(0,1100),0);assert.equal(keywordScrollProgress(550,1100),.5);assert.equal(keywordScrollProgress(1100,1100),1);
 assert.ok(keywordScrollProgress(100,1100)>0&&keywordScrollProgress(100,1100)<.1);
});

test('idle drift is continuous, varied and bounded',async()=>{
 const {keywordDrift}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 const first=keywordDrift(1,0,1.4),next=keywordDrift(1.016,0,1.4);assert.ok(Math.hypot(next.x-first.x,next.y-first.y)<.05);
 assert.notDeepEqual(first,keywordDrift(1,1,1.4));
 for(let t=0;t<200;t+=.3){const p=keywordDrift(t,2,1.4);assert.ok(Math.hypot(p.x,p.y)<=1.4);}
});

test('edge attraction always includes the two nearest available keywords',async()=>{
 const {nearestKeywordIndices}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
 assert.deepEqual([...nearestKeywordIndices([800,1200,900,1500],2)],[0,2]);
 assert.deepEqual([...nearestKeywordIndices([Infinity,700],2)],[1]);
});
