import { showHUD, showToast, Toast, LaunchProps } from "@raycast/api";
import { backend } from "./store.js";
export default async function Command({arguments:args}:LaunchProps<{arguments:{title:string}}>){
  try {await backend.add("task",args.title);await showHUD("Task added");}
  catch(e){await showToast({style:Toast.Style.Failure,title:"Task not saved",message:e instanceof Error?e.message:String(e)});}
}
