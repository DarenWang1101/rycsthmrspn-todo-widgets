import { showHUD, showToast, Toast, LaunchProps } from "@raycast/api";
import { backend } from "./store.js";
export default async function Command({arguments:args}:LaunchProps<{arguments:{title:string}}>){
  try {await backend.add("habit",args.title);await showHUD("Habit added");}
  catch(e){await showToast({style:Toast.Style.Failure,title:"Habit not saved",message:e instanceof Error?e.message:String(e)});}
}
