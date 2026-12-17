import { Action, ActionPanel, Form, showToast, Toast, useNavigation } from "@raycast/api";
import { useRef, useState } from "react";
import { backend, cleanTitle, ItemKind } from "./store.js";
import { failure } from "./hooks.js";

export function ItemForm({kind,item,onChanged}:{
  kind:ItemKind;item?:{id:number;title:string};onChanged:()=>Promise<void>;
}){
  const {pop}=useNavigation();
  const [error,setError]=useState<string>();
  const [busy,setBusy]=useState(false), guard=useRef(false);
  const title=(item?"Edit ":"Add ")+(kind==="task"?"Task":"Habit");
  async function submit(values:{title:string}){
    if(guard.current)return;
    let value:string;
    try{value=cleanTitle(values.title);}catch(e){setError((e as Error).message);return;}
    guard.current=true;setBusy(true);
    try {
      if(item)await backend.edit(kind,item.id,value);else await backend.add(kind,value);
      await onChanged();
      await showToast({style:Toast.Style.Success,title:item?"Saved":kind==="task"?"Task added":"Habit added"});
      pop();
    }catch(e){await failure(e);}
    finally{guard.current=false;setBusy(false);}
  }
  return <Form navigationTitle={title} isLoading={busy} actions={<ActionPanel><Action.SubmitForm title="Save" onSubmit={submit}/></ActionPanel>}>
    <Form.TextField id="title" title={kind==="task"?"Task":"Habit"} placeholder={kind==="task"?"Write the next task":"Name a recurring habit"}
      defaultValue={item?.title??""} error={error} onChange={()=>setError(undefined)}/>
  </Form>;
}
