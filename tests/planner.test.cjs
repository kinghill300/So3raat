const test = require('node:test');
const assert = require('node:assert/strict');
require('../catalog.js');
require('../planner.js');

const planner = SofraPlanner;
const preferences = ['tag:boiledEgg','tag:olive','tag:oliveOil','tag:oats','straw'];
const profile = {sex:'m',age:30,height:170,weight:117,activity:1.2,goal:'lose'};
const make = (target, exclusions=preferences, seed=4217) =>
  planner.generate(planner.eligible(exclusions),target,planner.macroTarget(target,117),seed);

test('maintenance, deficit, authorized adult calculator inputs and macro totals', () => {
  assert.equal(planner.calculate(profile).maintenance,2505);
  assert.equal(planner.calculate(profile).minimum,1500);
  assert.equal(planner.calculate({...profile,sex:'f'}).minimum,1200);
  assert.throws(()=>planner.calculate({...profile,weight:45}),/اختار التثبيت/);
  const {p,c,f} = planner.macroTarget(1500,117);
  assert(Math.abs(p*4+c*4+f*9-1500)<=2);
});

test('unique combinations and exclusions across all meal slots', () => {
  assert.equal(planner.count,2792);
  const days=make(1500);
  assert.equal(days.length,28);
  assert(days.every(day=>day.entries.length===4));
  assert(days.every(day=>Math.abs(day.delta)<=5));
  const exact=['straw'];
  for(const day of days) for(const {meal,items} of day.entries) {
    assert(items.every(item=>Number.isInteger(item.grams)&&item.grams>0));
    assert(!meal.tags.some(tag=>preferences.includes('tag:'+tag)));
    assert(!meal.items.some(item=>exact.includes(item.id)));
  }
  assert(new Set(days.map(day=>day.entries[1].meal.main)).size>=10);
});

test('swapping a meal changes unlocked portions and keeps locked ones', () => {
  const start=planner.toggleFixed(make(1500)[0],0,1500);
  const alt=planner.eligible(preferences)[1].find(meal=>meal.main==='kofta');
  const adjusted=planner.updateDay(start,1,alt.id,490,1500);
  assert.equal(adjusted.entries[1].meal.id,alt.id);
  assert(adjusted.entries[1].fixed);
  assert.deepEqual(adjusted.entries[0].items,start.entries[0].items);
  assert(adjusted.entries.slice(2).some((entry,i)=>Math.abs(entry.cal-start.entries[i+2].cal)>1));
  assert(Math.abs(adjusted.delta)<=5);
  const locked=planner.toggleFixed(planner.toggleFixed(adjusted,2,1500),3,1500);
  const over=planner.updateDay(locked,1,alt.id,850,1500);
  assert(Math.abs(over.delta)>12);
});

test('restoration retains portions and a high- and low-calorie plan are feasible', () => {
  for(const target of [1200,2200,3500]) {
    const original=make(target,[],target);
    assert(original.every(day=>Math.abs(day.delta)<=7));
    const serialized=original.map(day=>day.entries.map(entry=>({id:entry.meal.id,cal:entry.cal,fixed:entry.fixed})));
    const restored=planner.restore(serialized,target);
    assert.deepEqual(original.map(day=>day.entries.map(entry=>entry.items)),restored.map(day=>day.entries.map(entry=>entry.items)));
  }
  assert.equal(planner.restore([[{id:'missing',cal:150}]],1500),null);
  assert.throws(()=>planner.generate([[],[],[],[]],1500,{p:130,f:45},1),/الاستبعادات/);
});

test('individual ingredient substitution survives reload with the other ingredients intact', () => {
  const days=make(1800);
  const start=days[0];
  const grams=210;
  days[0]=planner.replaceItem(start,1,1,'boiledPotato',grams,1800);
  const swapped=days[0].entries[1];
  assert.deepEqual(swapped.items[1],{id:'boiledPotato',grams});
  assert.deepEqual(swapped.items[0],start.entries[1].items[0]);
  assert.deepEqual(swapped.items[2],start.entries[1].items[2]);
  assert(Math.abs(days[0].delta)<=5);
  const serialized=days.map(day=>day.entries.map(entry=>({id:entry.meal.id,cal:entry.cal,fixed:entry.fixed})));
  assert.deepEqual(planner.restore(serialized,1800)[0].entries[1].items,swapped.items);
});
