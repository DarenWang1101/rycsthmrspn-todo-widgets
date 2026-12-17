import { Action, ActionPanel, Icon, List, Color } from "@raycast/api";
import { useState } from "react";
import { backend, dateLabel, rangeLabel } from "./store.js";
import { useSnapshot, useWrite } from "./hooks.js";

export function HabitWeek({habitID,initialWeek,onChanged}:{habitID:number;initialWeek:number;onChanged:()=>Promise<void>}){
  const [week,setWeek]=useState(initialWeek);
  const {data,error,loading,refresh}=useSnapshot(week);
  const {write,writing}=useWrite(async()=>{await refresh();await onChanged();});
  const habit=data?.habits.find(h=>h.id===habitID);
  const navigation=()=>{
    return <>
      {week> -520&&<Action title="Previous Week" icon={Icon.ArrowLeft} shortcut={{modifiers:["cmd"],key:"["}} onAction={()=>setWeek(w=>Math.max(-520,w-1))}/>}
      {week<0&&<Action title="Next Week" icon={Icon.ArrowRight} shortcut={{modifiers:["cmd"],key:"]"}} onAction={()=>setWeek(w=>Math.min(0,w+1))}/>}
      {week!==0&&<Action title="Return to This Week" icon={Icon.Calendar} onAction={()=>setWeek(0)}/>}
      <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={{modifiers:["cmd"],key:"r"}} onAction={refresh}/>
    </>;
  };
  return <List navigationTitle={habit?habit.title:"Habit History"} isLoading={loading||writing} searchBarPlaceholder="Search dates">
    {!habit&&<List.EmptyView title={error?"Could not load habit":loading?"Loading…":"Habit no longer exists"} description={error||undefined}
      actions={<ActionPanel>{navigation()}</ActionPanel>}/>}
    {habit&&data&&<List.Section title={rangeLabel(data.days)} subtitle={habit.days.length+" / "+data.days.filter(day=>day<=data.today).length+" days logged"}>
      {data.days.map(day=>{
        const done=habit.days.includes(day),future=day>data.today;
        return <List.Item key={day} title={dateLabel(day)} subtitle={day===data.today?"Today":undefined}
          icon={{source:done?Icon.CheckCircle:Icon.Circle,tintColor:done?habit.color:Color.SecondaryText}}
          accessories={[{text:future?"Upcoming":done?"Logged":"Not logged"}]}
          actions={<ActionPanel>
            {!future&&<Action title={done?"Undo Habit Log":"Log Habit"} icon={done?Icon.Circle:Icon.CheckCircle}
              onAction={()=>write(()=>backend.setHabit(habit.id,day,!done),done?"Habit log removed":"Habit logged")}/>}
            {navigation()}
          </ActionPanel>}/>;
      })}
    </List.Section>}
    {habit&&error&&<List.Item title="Refresh failed" subtitle={error} icon={Icon.ExclamationMark} actions={<ActionPanel>{navigation()}</ActionPanel>}/>}
  </List>;
}
