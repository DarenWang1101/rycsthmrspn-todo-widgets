-- Run from the directory that contains the research-dashboard folder.
local config = arg and arg[1] or "."
local callbacks, pending, calls, views, saved = {}, {}, {}, {}, {}
local screen = {frame=function() return {x=0,y=0,w=1920,h=1080} end}
local function view(rect)
    local v={p={x=rect.x,y=rect.y},l=0,vis=false,front=0,evals={}}
    for _,name in ipairs({"windowStyle","transparent","shadow","allowTextEntry","allowNewWindows","closeOnEscape","behaviorAsLabels","html","size"}) do
        v[name]=function(self) return self end
    end
    function v:level(val) if val then self.l=val;return self end;return self.l end
    function v:topLeft(val) if val then self.p=val;return self end;return self.p end
    function v:show() self.vis=true;return self end
    function v:hide() self.vis=false;return self end
    function v:bringToFront(all) assert(all==false);self.front=self.front+1;self.l=3;return self end
    function v:isVisible() return self.vis end
    function v:evaluateJavaScript(s) self.evals[#self.evals+1]=s;return self end
    views[#views+1]=v
    return v
end
hs={
 configdir=config,
 drawing={windowLevels={floating=3,desktopIcon=-100}},
 screen={allScreens=function() return {screen} end,primaryScreen=function() return screen end,watcher={new=function() return {start=function(self) return self end} end}},
 settings={get=function(k) return saved[k] end,set=function(k,v) saved[k]=v end},
 json={encode=function() return '[]' end,decode=function(s) if s=="err" then return {error="Item no longer exists."} end;return {today="2026-12-17"} end},
 task={new=function(path,cb,args)
     assert(type(args)=="table","hs.task.new third argument must be table")
     calls[#calls+1]=args
     return {start=function(self) pending[#pending+1]=cb;return self end}
 end},
 webview={new=view,usercontent={new=function() return {setCallback=function(self,fn) callbacks[#callbacks+1]=fn;return self end} end}},
 urlevent={bind=function() end},
 timer={doEvery=function() return {} end},
 alert={show=function() end},
}
local function flush(code,err)
    assert(#pending>0)
    table.remove(pending,1)(code or 0,'{"today":"2026-12-17"}',err or "")
end
local M=dofile(config.."/research-dashboard/init.lua")
assert(#views==2 and views[1].front>0 and views[2].front>0)
assert(calls[1][3]=="0")
callbacks[1]({body={action="ready"}})
callbacks[2]({body={action="ready"}})
flush();flush()
assert(#pending==0)
for _,offset in ipairs({-1.0,0.0,-520.0}) do
    callbacks[2]({body={action="week",offset=offset}})
    assert(calls[#calls][3]==string.format("%d",offset))
    flush()
end
callbacks[1]({body={action="mutate",cmd="archive-task",args={"999"}}})
assert(calls[#calls][2]=="archive-task")
flush(1,"err")
assert(calls[#calls][2]=="snapshot","failed mutation must refresh")
flush()
callbacks[1]({body={action="pin"}})
assert(M.status().tasks.pinned==false)
assert(M.status().tasks.level==-99)
M.reset()
assert(M.status().tasks.pinned and M.status().habits.pinned)
assert(M.status().tasks.visible and M.status().habits.visible)
print("PASS: mock native bridge constructor, floating-point offsets, failed-write refresh, initial raise, pin toggle and reset.")
