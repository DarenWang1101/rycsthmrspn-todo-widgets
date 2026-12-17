import { Color, Icon, launchCommand, LaunchType, MenuBarExtra, showHUD } from "@raycast/api";
import { backend } from "./store.js";
import { useSnapshot, useWrite } from "./hooks.js";
export default function Command(){
  const {data,error,loading,refresh}=useSnapshot(0,0);
  const {write}=useWrite(refresh,true);
  const tasks=data?.tasks??[], habits=data?.habits??[];
  const pending=tasks.filter(t=>!t.completed_day);
  const logged=habits.filter(h=>data&&h.days.includes(data.today)).length;
  async function open(name:string){
    try{await launchCommand({name,type:LaunchType.UserInitiated});}
    catch(e){await showHUD(e instanceof Error?e.message:"Could not open dashboard");}
  }
  return <MenuBarExtra icon={{source:Icon.CheckCircle,tintColor:pending.length?Color.PrimaryText:Color.Green}}
    title={data?String(pending.length):undefined} tooltip="Research Dashboard" isLoading={loading}>
    <MenuBarExtra.Item title="Open Research Dashboard" onAction={()=>open("dashboard")}/>
    <MenuBarExtra.Item title="Open Today’s Tasks" onAction={()=>open("today")}/>
    {error&&<MenuBarExtra.Item title="Data unavailable — Refresh" onAction={refresh}/>}
    <MenuBarExtra.Section title={"Today · "+pending.length+" remaining"}>
      {tasks.slice(0,12).map(t=><MenuBarExtra.Item key={t.id} title={(t.completed_day?"✓ ":"○ ")+t.title} onAction={()=>write(()=>backend.setTask(t.id,!t.completed_day),t.completed_day?"Reopened":"Completed")}/>)}
      {tasks.length>12&&<MenuBarExtra.Item title="View all tasks…" onAction={()=>open("today")}/>}
    </MenuBarExtra.Section>
    <MenuBarExtra.Section title={"Habits · "+logged+"/"+habits.length+" today"}>
      {habits.slice(0,12).map(h=>{const done=!!data&&h.days.includes(data.today);return <MenuBarExtra.Item key={h.id} title={(done?"✓ ":"○ ")+h.title}
        onAction={()=>data&&write(()=>backend.setHabit(h.id,data.today,!done),done?"Habit log removed":"Habit logged")}/>;})}
      {habits.length>12&&<MenuBarExtra.Item title="View all habits…" onAction={()=>open("habits")}/>}
    </MenuBarExtra.Section>
    <MenuBarExtra.Item title="Refresh" onAction={refresh}/>
  </MenuBarExtra>;
}
