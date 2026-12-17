import { Action, ActionPanel, Icon, List, showToast, Toast } from "@raycast/api";
import { widgetAction, WidgetAction } from "./store.js";
import { failure } from "./hooks.js";

const commands:{id:WidgetAction;title:string;description:string;icon:Icon}[]=[
  {id:"tasks",title:"Show Today Widget",description:"Display the to-do card",icon:Icon.List},
  {id:"habits",title:"Show Habits Widget",description:"Display the weekly habit card",icon:Icon.Calendar},
  {id:"toggle",title:"Toggle Both Widgets",description:"Hide both or restore both",icon:Icon.Eye},
  {id:"pin",title:"Toggle Both Pins",description:"Switch between floating and desktop mode",icon:Icon.Pin},
  {id:"refresh",title:"Refresh Widgets",description:"Request a fresh database snapshot",icon:Icon.ArrowClockwise},
  {id:"reset",title:"Reset Widget Layout",description:"Restore visible, expanded, pinned positions",icon:Icon.ArrowClockwise},
];
export default function Command(){
  async function invoke(action:WidgetAction){try{await widgetAction(action);await showToast({style:Toast.Style.Success,title:"Widget request sent"});}catch(e){await failure(e);}}
  return <List navigationTitle="Dashboard Widget Controls" searchBarPlaceholder="Find a widget command">
    {commands.map(c=><List.Item key={c.id} title={c.title} subtitle={c.description} icon={c.icon}
      actions={<ActionPanel><Action title={c.title} onAction={()=>invoke(c.id)}/></ActionPanel>}/>)}
  </List>;
}
