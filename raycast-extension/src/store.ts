import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);
export interface Task { id: number; title: string; created_day: string; completed_day: string | null }
export interface Habit { id: number; title: string; color: string; days: string[] }
export interface Snapshot { today: string; week: number; days: string[]; tasks: Task[]; habits: Habit[] }
export type ItemKind = "task" | "habit";
export type WidgetAction = "tasks" | "habits" | "toggle" | "pin" | "reset" | "refresh";
const allowedWidgetActions = new Set<WidgetAction>(["tasks","habits","toggle","pin","reset","refresh"]);
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (x: unknown): x is string => typeof x === "string" && datePattern.test(x);
const isID = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x>0;
const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x!==null && !Array.isArray(x);

export function validateSnapshot(x: unknown): Snapshot {
  if (!isRecord(x) || !isDay(x.today) || typeof x.week!=="number" || !Number.isInteger(x.week) ||
      !Array.isArray(x.days) || x.days.length!==7 || !x.days.every(isDay) ||
      !Array.isArray(x.tasks) || !Array.isArray(x.habits)) throw new Error("Invalid dashboard snapshot. Check your Hammerspoon installation.");
  for(const task of x.tasks) {
    if(!isRecord(task)||!isID(task.id)||typeof task.title!=="string"||!isDay(task.created_day)||
       !(task.completed_day===null||isDay(task.completed_day))) throw new Error("Invalid task in dashboard snapshot.");
  }
  for(const habit of x.habits) {
    if(!isRecord(habit)||!isID(habit.id)||typeof habit.title!=="string"||typeof habit.color!=="string"||
       !/^#[0-9a-f]{6}$/i.test(habit.color)||!Array.isArray(habit.days)||!habit.days.every(isDay)) throw new Error("Invalid habit in dashboard snapshot.");
  }
  return x as unknown as Snapshot;
}
export function cleanTitle(value: string): string {
  const title=value.trim();
  if (!title || Array.from(title).length>200 || /[\x00-\x1f]/.test(title)) throw new Error("Enter 1–200 characters on one line.");
  return title;
}
function id(value: number): string {
  if(!isID(value)) throw new Error("Invalid item ID.");
  return String(value);
}
function errorMessage(error: unknown): string {
  const e=error as { stderr?: string; message?: string; killed?: boolean };
  if (e.killed) return "Dashboard storage timed out. Retry after checking the local database.";
  if (e.stderr) {
    try {const decoded=JSON.parse(e.stderr);if (typeof decoded.error==="string") return decoded.error;} catch { /* normal shell error */ }
    if (e.stderr.includes("No such file")) return "Dashboard backend not found. Install the accepted Hammerspoon dashboard first.";
    return e.stderr.trim().slice(0,400);
  }
  return e.message || "Dashboard command failed.";
}
export function createBackend(options: { script?: string; env?: NodeJS.ProcessEnv } = {}) {
  const script=options.script ?? join(homedir(),".hammerspoon","research-dashboard","run-store");
  const env=options.env ?? process.env;
  async function run(args: string[]): Promise<unknown> {
    try {
      const { stdout }=await exec("/bin/bash",[script,...args],{env,encoding:"utf8",timeout:15000,maxBuffer:8*1024*1024});
      try{return JSON.parse(stdout);}catch{throw new Error("Dashboard backend returned invalid JSON.");}
    } catch(error) {throw new Error(errorMessage(error));}
  }
  async function write(args:string[]):Promise<void> {
    const reply=await run(args);
    if(!isRecord(reply)||reply.ok!==true)throw new Error("Storage did not confirm the write.");
  }
  return {
    async snapshot(week=0):Promise<Snapshot> {
      if(!Number.isInteger(week)||week< -520||week>0)throw new Error("Choose this week or a previous week.");
      const result=validateSnapshot(await run(["snapshot",String(week)]));
      if(result.week!==week)throw new Error("Dashboard returned a different week.");
      return result;
    },
    add(kind:ItemKind,title:string){return write(["add-"+kind,cleanTitle(title)]);},
    edit(kind:ItemKind,itemID:number,title:string){return write(["edit-"+kind,id(itemID),cleanTitle(title)]);},
    setTask(itemID:number,done:boolean){return write(["set-task",id(itemID),done?"1":"0"]);},
    setHabit(itemID:number,day:string,done:boolean){
      if(!isDay(day))throw new Error("Choose a valid date.");
      return write(["set-habit",id(itemID),day,done?"1":"0"]);
    },
    archive(kind:ItemKind,itemID:number){return write(["archive-"+kind,id(itemID)]);},
  };
}
export const backend=createBackend();
export async function widgetAction(action:WidgetAction):Promise<void> {
  if(!allowedWidgetActions.has(action))throw new Error("Invalid widget action.");
  try {await exec("/usr/bin/open",["-g","hammerspoon://research-dashboard?action="+action],{timeout:5000});}
  catch(e){throw new Error(errorMessage(e));}
}
export function rangeLabel(days:string[]):string {return days[0].slice(5).replace("-","/")+" – "+days[6].slice(5).replace("-","/");}
export function dateLabel(day:string):string {
  const date=new Date(day+"T12:00:00");
  return new Intl.DateTimeFormat(undefined,{weekday:"short",month:"short",day:"numeric"}).format(date);
}
