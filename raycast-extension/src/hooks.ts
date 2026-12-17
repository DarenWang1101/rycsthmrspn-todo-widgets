import { useCallback, useEffect, useRef, useState } from "react";
import { showHUD, showToast, Toast } from "@raycast/api";
import { backend, Snapshot } from "./store.js";

export function useSnapshot(week=0,pollMs=3000) {
  const [data,setData]=useState<Snapshot>();
  const [error,setError]=useState("");
  const mounted=useRef(false), serial=useRef(0);
  const refresh=useCallback(async()=>{
    const request=++serial.current;
    try {
      const next=await backend.snapshot(week);
      if(mounted.current&&request===serial.current){setData(next);setError("");}
    } catch(e) {
      if(mounted.current&&request===serial.current)setError(e instanceof Error?e.message:String(e));
    }
  },[week]);
  useEffect(()=>{
    mounted.current=true;
    void refresh();
    const timer=pollMs>0?setInterval(()=>void refresh(),pollMs):undefined;
    return()=>{mounted.current=false;serial.current++;if(timer)clearInterval(timer);};
  },[refresh,pollMs]);
  return {data:data?.week===week?data:undefined,error,refresh,loading:(!data||data.week!==week)&&!error};
}

export async function failure(e:unknown){
  await showToast({style:Toast.Style.Failure,title:"Dashboard error",message:e instanceof Error?e.message:String(e)});
}
// Guard repeated clicks in a single active view; database still serializes writers across views.
export function useWrite(refresh:()=>Promise<void>,menuBar=false){
  const busy=useRef(false);
  const [writing,setWriting]=useState(false);
  const write=useCallback(async(fn:()=>Promise<void>,title:string)=>{
    if(busy.current)return false;
    busy.current=true;setWriting(true);
    try {
      await fn();await refresh();
      if(menuBar)await showHUD(title);else await showToast({style:Toast.Style.Success,title});return true;
    }catch(e){if(menuBar)await showHUD(e instanceof Error?e.message:"Dashboard error");else await failure(e);await refresh();return false;}
    finally{busy.current=false;setWriting(false);}
  },[refresh,menuBar]);
  return {write,writing};
}
