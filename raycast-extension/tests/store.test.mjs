import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createBackend, validateSnapshot, cleanTitle, rangeLabel, dateLabel } from "../src/store.ts";

const script=process.env.DASHBOARD_TEST_BACKEND||join(dirname(fileURLToPath(import.meta.url)),"fixture","run-store");
async function fixture(t){
  const temp=await mkdtemp(join(tmpdir(),"raycast-dashboard-test-"));
  t.after(()=>rm(temp,{recursive:true,force:true}));
  return createBackend({script,env:{...process.env,RESEARCH_DASHBOARD_DATA:temp}});
}
test("task workflow against the existing dashboard CLI",async t=>{
  const db=await fixture(t);
  assert.deepEqual((await db.snapshot()).tasks,[]);
  await db.add("task","日本語研究ノート 'quoted' & $(echo safe)");
  let state=await db.snapshot();const task=state.tasks[0];
  assert.equal(task.title,"日本語研究ノート 'quoted' & $(echo safe)");
  await db.edit("task",task.id,"Read manuscript");
  await db.setTask(task.id,true);
  state=await db.snapshot();
  assert.equal(state.tasks[0].completed_day,state.today);
  assert.equal(state.tasks[0].title,"Read manuscript");
  await db.setTask(task.id,false);
  assert.equal((await db.snapshot()).tasks[0].completed_day,null);
  await db.archive("task",task.id);
  assert.deepEqual((await db.snapshot()).tasks,[]);
  await assert.rejects(db.setTask(task.id,true),/no longer exists/);
});
test("habit workflow, past weeks, log and undo, no future writes",async t=>{
  const db=await fixture(t);
  await db.add("habit","Reading");
  let s=await db.snapshot();const id=s.habits[0].id;
  let previous=await db.snapshot(-1);
  await db.setHabit(id,s.today,true);
  await db.setHabit(id,s.today,true);
  await db.setHabit(id,previous.days[0],true);
  assert.deepEqual((await db.snapshot()).habits[0].days,[s.today]);
  assert.deepEqual((await db.snapshot(-1)).habits[0].days,[previous.days[0]]);
  await db.setHabit(id,s.today,false);
  assert.deepEqual((await db.snapshot()).habits[0].days,[]);
  await db.edit("habit",id,"Paper reading");
  assert.equal((await db.snapshot()).habits[0].title,"Paper reading");
  await assert.rejects(db.setHabit(id,"2999-01-01",true),/earlier date/);
  await db.archive("habit",id);
  assert.deepEqual((await db.snapshot()).habits,[]);
});
test("integer weeks and range validation",async t=>{
  const db=await fixture(t);const s=await db.snapshot(-1.0);
  assert.equal(s.week,-1);assert.equal(s.days.length,7);assert.match(rangeLabel(s.days),/\d{2}\/\d{2} – \d{2}\/\d{2}/);
  assert.ok(dateLabel(s.days[0]));
  await assert.rejects(db.snapshot(-1.5),/previous week/);
  await assert.rejects(db.snapshot(1),/previous week/);
});
test("concurrent Raycast/desktop writers share a transactional store",async t=>{
  const db=await fixture(t);await db.snapshot();
  await Promise.all(Array.from({length:16},(_,i)=>db.add("task","Task "+i)));
  assert.equal((await db.snapshot()).tasks.length,16);
});
test("invalid input and malformed storage responses are rejected",async t=>{
  const db=await fixture(t);
  assert.throws(()=>cleanTitle("   "),/Enter 1/);
  assert.throws(()=>cleanTitle("x".repeat(201)),/Enter 1/);
  assert.throws(()=>cleanTitle("x\ny"),/Enter 1/);
  assert.throws(()=>validateSnapshot({today:"2026-12-17",week:0,days:[],tasks:[],habits:[]}),/Invalid dashboard snapshot/);
  assert.throws(()=>db.setTask(-1,true),/Invalid item ID/);
  assert.throws(()=>db.setHabit(1,"not a date",true),/valid date/);
  await assert.rejects(createBackend({script:"/missing/dashboard/run-store"}).snapshot(),/backend not found/);
});
