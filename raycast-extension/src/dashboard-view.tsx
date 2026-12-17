import { Action, ActionPanel, Alert, Color, confirmAlert, Icon, List } from "@raycast/api";
import { useState } from "react";
import { backend, Habit, ItemKind, rangeLabel, Task } from "./store.js";
import { useSnapshot, useWrite } from "./hooks.js";
import { ItemForm } from "./item-form.js";
import { HabitWeek } from "./habit-week.js";

type Filter="all"|"tasks"|"habits";
export function DashboardView({initialFilter="all"}:{initialFilter?:Filter}){
  const [filter,setFilter]=useState<Filter>(initialFilter);
  const [week,setWeek]=useState(0);
  const {data,loading,error,refresh}=useSnapshot(week);
  const {write,writing}=useWrite(refresh);
  const tasks=data?.tasks??[],habits=data?.habits??[];
  const showTasks=filter!=="habits",showHabits=filter!=="tasks";
  const open=tasks.filter(t=>!t.completed_day),done=tasks.filter(t=>t.completed_day);
  async function archive(kind:ItemKind,item:{id:number;title:string}){
    if(await confirmAlert({title:"Archive "+item.title+"?",message:"The item is hidden from the dashboard; its records remain in SQLite.",
      primaryAction:{title:"Archive",style:Alert.ActionStyle.Destructive}}))
      await write(()=>backend.archive(kind,item.id),"Archived");
  }
  function commonActions(preferred:ItemKind){
    const other=preferred==="task"?"habit":"task";
    return <>
      <Action.Push title={preferred==="task"?"Add Task":"Add Habit"} icon={Icon.Plus}
        shortcut={{modifiers:["cmd"],key:"n"}} target={<ItemForm kind={preferred} onChanged={refresh}/>}/>
      <Action.Push title={other==="task"?"Add Task":"Add Habit"} icon={Icon.Plus}
        target={<ItemForm kind={other} onChanged={refresh}/>}/>
      <Action title="Refresh Dashboard" icon={Icon.ArrowClockwise} shortcut={{modifiers:["cmd"],key:"r"}} onAction={refresh}/>
    </>;
  }
  function weekActions(){
    return <>
      {week> -520&&<Action title="Previous Week" icon={Icon.ArrowLeft} shortcut={{modifiers:["cmd"],key:"["}} onAction={()=>setWeek(w=>Math.max(-520,w-1))}/>}
      {week<0&&<Action title="Next Week" icon={Icon.ArrowRight} shortcut={{modifiers:["cmd"],key:"]"}} onAction={()=>setWeek(w=>Math.min(0,w+1))}/>}
      {week!==0&&<Action title="Return to This Week" icon={Icon.Calendar} onAction={()=>setWeek(0)}/>}
    </>;
  }
  function taskItem(task:Task){
    const complete=!!task.completed_day;
    return <List.Item key={"task-"+task.id} title={task.title}
      icon={{source:complete?Icon.CheckCircle:Icon.Circle,tintColor:complete?Color.Green:Color.SecondaryText}}
      accessories={[{text:complete?"Done":data&&task.created_day<data.today?"Carried over":"Pending"}]}
      keywords={["task","todo",complete?"completed":"pending"]}
      actions={<ActionPanel>
        <Action title={complete?"Reopen Task":"Complete Task"} icon={complete?Icon.Circle:Icon.CheckCircle}
          onAction={()=>write(()=>backend.setTask(task.id,!complete),complete?"Task reopened":"Task completed")}/>
        <Action.Push title="Edit Task" icon={Icon.Pencil} target={<ItemForm kind="task" item={task} onChanged={refresh}/>}/>
        <Action title="Archive Task" icon={Icon.Trash} style={Action.Style.Destructive}
          shortcut={{modifiers:["cmd","shift"],key:"backspace"}} onAction={()=>archive("task",task)}/>
        {commonActions("task")}
      </ActionPanel>}/>;
  }
  function habitItem(habit:Habit){
    const todayDone=!!data&&habit.days.includes(data.today);
    const target=<HabitWeek habitID={habit.id} initialWeek={week} onChanged={refresh}/>;
    const progress=data?habit.days.length+" / "+data.days.filter(d=>d<=data.today).length:"";
    return <List.Item key={"habit-"+habit.id} title={habit.title}
      icon={{source:week===0&&todayDone?Icon.CheckCircle:Icon.Circle,tintColor:habit.color}}
      accessories={[{text:progress},{text:week===0?(todayDone?"Logged today":"Due today"):"History"}]}
      keywords={["habit","weekly",week===0&&todayDone?"logged":"check in"]}
      actions={<ActionPanel>
        {week===0&&data&&<Action title={todayDone?"Undo Today's Log":"Log Today"} icon={todayDone?Icon.Circle:Icon.CheckCircle}
          onAction={()=>write(()=>backend.setHabit(habit.id,data.today,!todayDone),todayDone?"Habit log removed":"Habit logged")}/>}
        <Action.Push title="View Week and Log Date" icon={Icon.Calendar} target={target}/>
        <Action.Push title="Edit Habit" icon={Icon.Pencil} target={<ItemForm kind="habit" item={habit} onChanged={refresh}/>}/>
        <Action title="Archive Habit" icon={Icon.Trash} style={Action.Style.Destructive} shortcut={{modifiers:["cmd","shift"],key:"backspace"}}
          onAction={()=>archive("habit",habit)}/>
        {weekActions()}
        {commonActions("habit")}
      </ActionPanel>}/>;
  }
  return <List navigationTitle="Research Dashboard" searchBarPlaceholder="Search tasks and habits…" isLoading={loading||writing}
    searchBarAccessory={<List.Dropdown tooltip="View" value={filter} onChange={value=>setFilter(value as Filter)}>
      <List.Dropdown.Item title="All" value="all"/><List.Dropdown.Item title="Today" value="tasks"/><List.Dropdown.Item title="Habits" value="habits"/>
    </List.Dropdown>}>
    {error&&<List.Item title="Dashboard data unavailable" subtitle={error} icon={Icon.ExclamationMark}
      actions={<ActionPanel><Action title="Retry" icon={Icon.ArrowClockwise} onAction={refresh}/></ActionPanel>}/>}
    {data&&showTasks&&<List.Section title="Today · To Do" subtitle={open.length+" remaining"}>
      {open.map(taskItem)}
    </List.Section>}
    {data&&showTasks&&done.length>0&&<List.Section title="Completed Today" subtitle={String(done.length)}>{done.map(taskItem)}</List.Section>}
    {data&&showHabits&&<List.Section title={"Habits · "+rangeLabel(data.days)} subtitle={week===0?"This week":"Previous week"}>
      {habits.map(habitItem)}
      <List.Item title="Browse Habit Weeks" subtitle={week===0?"This week":rangeLabel(data.days)} icon={Icon.Calendar}
        actions={<ActionPanel>{weekActions()}{commonActions("habit")}</ActionPanel>}/>
    </List.Section>}
    <List.Section title="Create">
      {showTasks&&<List.Item title="Add Task" icon={Icon.Plus} actions={<ActionPanel>
        <Action.Push title="Add Task" target={<ItemForm kind="task" onChanged={refresh}/>}/>
      </ActionPanel>}/>}
      {showHabits&&<List.Item title="Add Habit" icon={Icon.Plus} actions={<ActionPanel>
        <Action.Push title="Add Habit" target={<ItemForm kind="habit" onChanged={refresh}/>}/>
      </ActionPanel>}/>}
    </List.Section>
    <List.EmptyView title="No matches" description="Try another search, or add an item." actions={<ActionPanel>{commonActions(filter==="habits"?"habit":"task")}</ActionPanel>}/>
  </List>;
}
