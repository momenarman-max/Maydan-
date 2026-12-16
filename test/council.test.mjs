import test from 'node:test';
import assert from 'node:assert/strict';
import {balance,worlds,scenarios,cases,records,meter,lesson,review} from '../council-model.js';

test('Council examples map to eight distinct training records and retain the schedule boundary',()=>{
 assert.deepEqual(Object.keys(cases).sort(),Object.keys(records).sort());
 assert.equal(new Set(Object.values(records).map(([r])=>r.event_type+r.scenario_id)).size,8);
 assert.ok(Object.values(records).flat().every(r=>r.simulated));
 assert.equal(meter.facility_group,lesson.facility_group);
 assert.equal(Date.parse(meter.window_end),Date.parse(lesson.window_start));
 assert.equal(Date.parse(meter.window_end)-Date.parse(meter.window_start),3600000);
 assert.equal(Date.parse(lesson.window_end)-Date.parse(lesson.window_start),52*60000);
});
test('One-hour budget includes equality and separates deferral from avoided demand',()=>{
 assert.deepEqual([0,1,2].map(i=>scenarios(150,i).map(r=>r.grid)),[[130,170,90,130],[100,140,80,120],[70,110,70,110]]);
 const loss={...worlds[0],sun:0};
 assert.deepEqual([0,1,2].map(i=>balance(loss,150,i).margin),[-30,0,30]);
 assert.equal(balance(loss,150,1).fits,true);
 assert.equal(balance(loss,150,0).required,30);
 assert.equal(balance(loss,100,2).fits,false);
 assert.equal(balance({extra:10,sun:160},100,0).grid,0);
 assert.throws(()=>balance(loss,NaN,0));
});
test('Three-day review catches exceedances even when mean is on target, never imputes missing days',()=>{
 assert.deepEqual(review(['١٤٠','155','۱۵۵'],150,150),{mean:150,gap:0,over:2});
 assert.deepEqual(review(['٠','1٫5','1,5'],2,2),{mean:1,gap:-1,over:0});
 for(const raw of [['','2','3'],['1','2'],['1','-1','2'],['1','x','2'],['0','1','1e900']])assert.equal(review(raw,150,150),null);
});
