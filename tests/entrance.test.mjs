import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const source=stripTypeScriptTypes(fs.readFileSync('src/lib/entrance.ts','utf8'));
const {entranceAt,keywordFillPercent,entranceTiming:t}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
test('earlier hero fill and delayed second stage keep their absolute page-entry schedule',()=>{
 assert.equal(t.firstSpin,0);assert.equal(t.flowerSpeedRamp,.8);assert.equal(t.drainStart,.9);assert.equal(t.drain,4);
 assert.equal(t.firstSpinDuration,5.2);assert.equal(t.secondSpin,6.9);assert.equal(entranceAt(.89).drain,0);assert.equal(entranceAt(4.9).drain,1);
 assert.equal(t.fillStart,2.1);assert.equal(t.fill,2.4);assert.equal(entranceAt(2.09).fill,0);assert.equal(entranceAt(4.5).fill,1);assert.ok(Math.abs(t.secondSpin-(t.fillStart+t.fill+2.4))<1e-9);assert.ok(Math.abs(t.dust-(t.secondSpin+.3))<1e-9);
 assert.equal(entranceAt(t.secondSpin).scroll,0);assert.equal(entranceAt(t.dust).dust,0);
 assert.equal(entranceAt(9.31).scroll,1);assert.equal(entranceAt(10.21).dust,1);assert.equal(entranceAt(t.end).done,true);assert.equal(entranceAt(10).done,false);
});

test('floating keyword fill follows its paragraph while the opening schedule stays fixed',()=>{
 assert.equal(t.fillStart,2.1);assert.equal(t.fill,2.4);
 assert.equal(keywordFillPercent(0,40,20,100),0);
 assert.equal(keywordFillPercent(.5,40,20,100),50);
 assert.equal(keywordFillPercent(1,40,20,100),100);
 assert.equal(keywordFillPercent(.3,80,20,100),0);
 assert.equal(keywordFillPercent(.3,0,20,100),100);
});
