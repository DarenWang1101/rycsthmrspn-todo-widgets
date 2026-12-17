-- Research Dashboard bridge hotfix v0.1.1
-- Transparent theme add-on v1
-- Hammerspoon 1.x (Lua). No changes to existing hotkeys or global window settings.
local M = {}
local root = hs.configdir .. "/research-dashboard"
local f = assert(io.open(root .. "/widget.html", "r"))
local html = f:read("*a"); f:close()
local windows, controllers, prefs, drag = {}, {}, {}, {}
local sizes = {tasks={w=310,h=278},habits={w=440,h=250}}
local week, running, refreshWanted, queue = 0, nil, false, {}
local ready = {}
local snapshotFailed = false
local levels = hs.drawing.windowLevels
local function js(k, fn, arg)
    if windows[k] and ready[k] then windows[k]:evaluateJavaScript(fn .. "(" .. arg .. ")") end
end
local function quote(v)
    if type(v)=="string" then return hs.json.encode({v}):sub(2,-2) end
    return hs.json.encode(v)
end
local function report(k, err)
    js(k,"dashboardError",quote(err))
end
local function position(k)
    return windows[k]:topLeft()
end
local function save(k)
    local p = position(k)
    prefs[k].x, prefs[k].y = p.x, p.y
    hs.settings.set("research.dashboard."..k,prefs[k])
end
local function clamp(k,x,y)
    local s = sizes[k]
    local w = s.w
    local h = prefs[k].compact and 46 or s.h
    local chosen, best
    for _,screen in ipairs(hs.screen.allScreens()) do
        local r=screen:frame()
        local dx=math.max(r.x-x,0,x-(r.x+r.w))
        local dy=math.max(r.y-y,0,y-(r.y+r.h))
        local d=dx*dx+dy*dy
        if not best or d<best then chosen,best=r,d end
    end
    if not chosen then return {x=x,y=y} end
    return {x=math.max(chosen.x,math.min(x,chosen.x+math.max(0,chosen.w-w))),
            y=math.max(chosen.y,math.min(y,chosen.y+math.max(0,chosen.h-h)))}
end
local function apply(k)
    local p,w=prefs[k],windows[k]
    w:level(p.pinned and levels.floating or (levels.desktopIcon+1))
    w:size({w=sizes[k].w,h=p.compact and 46 or sizes[k].h})
    local pos=position(k)
    w:topLeft(clamp(k,pos.x,pos.y))
    if p.visible and p.pinned then w:bringToFront(false) end
    js(k,"dashboardPrefs",quote({pinned=p.pinned,compact=p.compact,theme=p.theme}))
    save(k)
end
local function setVisible(k, visible)
    prefs[k].visible=visible
    if visible then
        windows[k]:show()
        apply(k)
    else windows[k]:hide(); save(k) end
end
local pump
local function requestRefresh()
    refreshWanted=true; pump()
end
local function run(args, completion)
    local t
    t=hs.task.new("/bin/bash",function(code,out,err)
        running=nil
        completion(code,out,err)
        pump()
    end,(function()
        local a={root.."/run-store"}
        for _,v in ipairs(args) do a[#a+1]=v end
        return a
    end)())
    if not t then completion(1,"","Could not construct storage task"); return end
    running=t
    if not t:start() then running=nil; completion(1,"","Could not start storage task"); pump() end
end
pump=function()
    if running then return end
    if #queue>0 then
        local job=table.remove(queue,1)
        run(job.args,function(code,out,err)
            if code==0 then
                if job.kind then js(job.kind,"dashboardResult",'true,""') end
                refreshWanted=true
            else
                local ok,decoded=pcall(hs.json.decode,err or "")
                local message=(ok and type(decoded)=="table" and decoded.error) or "Storage command failed; check Console."
                if job.kind then js(job.kind,"dashboardResult","false,"..quote(message)) else hs.alert.show(message) end
                print("[Research Dashboard] "..tostring(err))
                refreshWanted=true
            end
        end)
    elseif refreshWanted then
        refreshWanted=false
        local requested=week
        run({"snapshot",string.format("%d",requested)},function(code,out,err)
            if code==0 then
                -- Raw JSON keeps empty arrays intact; verify it is valid before evaluation.
                local ok,res=pcall(hs.json.decode,out)
                if ok and type(res)=="table" and res.today and requested==week then
                    for k in pairs(windows) do
                        js(k,"dashboardReceive",out)
                        if snapshotFailed then report(k,"") end
                    end
                    snapshotFailed=false
                end
            else
                snapshotFailed=true
                for k in pairs(windows) do report(k,"Database unavailable. Check Hammerspoon Console.") end
                print("[Research Dashboard] "..tostring(err))
            end
        end)
    end
end
local allowed={["add-task"]=1,["edit-task"]=2,["set-task"]=2,["archive-task"]=1,
 ["add-habit"]=1,["edit-habit"]=2,["archive-habit"]=1,["set-habit"]=3}
local function mutate(k,m)
    local count=allowed[m.cmd]
    if not count or type(m.args)~="table" or #m.args~=count then
        js(k,"dashboardResult",'false,"Invalid command"'); return
    end
    local args={m.cmd}
    for _,v in ipairs(m.args) do
        if type(v)~="string" or #v>1000 or v:find("%z") then
            js(k,"dashboardResult",'false,"Invalid argument"'); return
        end
        args[#args+1]=v
    end
    queue[#queue+1]={args=args,kind=k}; pump()
end
local function handle(k,m)
    if type(m)~="table" then return end
    local p,w=prefs[k],windows[k]
    if m.action=="ready" then ready[k]=true; apply(k); requestRefresh()
    elseif m.action=="mutate" then mutate(k,m)
    elseif m.action=="pin" then p.pinned=not p.pinned; apply(k)
    elseif m.action=="theme" then p.theme=({dark="light",light="transparent",transparent="dark"})[p.theme] or "dark"; apply(k)
    elseif m.action=="compact" then p.compact=not p.compact; apply(k)
    elseif m.action=="hide" then setVisible(k,false)
    elseif m.action=="week" and k=="habits" then
        if type(m.offset)=="number" and m.offset%1==0 and m.offset>=-520 and m.offset<=0 then week=math.floor(m.offset); requestRefresh() end
    elseif m.action=="drag-start" then drag[k]={mouse=hs.mouse.absolutePosition(),pos=position(k)}
    elseif m.action=="drag-move" and drag[k] then
        local d,mouse=drag[k],hs.mouse.absolutePosition()
        w:topLeft(clamp(k,d.pos.x+mouse.x-d.mouse.x,d.pos.y+mouse.y-d.mouse.y))
    elseif m.action=="drag-end" then drag[k]=nil; save(k)
    end
end
local primary=hs.screen.primaryScreen():frame()
for _,k0 in ipairs({"tasks","habits"}) do
    local k=k0
    local defaults={pinned=true,compact=false,visible=true,theme="dark",
        x=primary.x+primary.w-sizes[k].w-22,y=primary.y+(k=="tasks" and 20 or 318)}
    local stored=hs.settings.get("research.dashboard."..k) or {}
    for key,value in pairs(defaults) do if type(stored[key])~=type(value) then stored[key]=value end end
    prefs[k]=stored
    local pos=clamp(k,stored.x,stored.y)
    local u=hs.webview.usercontent.new("dashboard"):setCallback(function(msg) handle(k,msg.body) end)
    controllers[k]=u
    local w=hs.webview.new({x=pos.x,y=pos.y,w=sizes[k].w,h=stored.compact and 46 or sizes[k].h},{privateBrowsing=true},u)
    windows[k]=w
    w:windowStyle(0):transparent(true):shadow(true):allowTextEntry(true):allowNewWindows(false):closeOnEscape(false)
    -- Join ordinary Spaces. Fullscreen/system overlays intentionally not forced.
    w:behaviorAsLabels({"canJoinAllSpaces","stationary"})
    w:level(stored.pinned and levels.floating or (levels.desktopIcon+1))
    w:html((html:gsub("__KIND__",k)))
    if stored.visible then
        w:show()
        if stored.pinned then w:bringToFront(false) end
    end
end
M.refresh=requestRefresh
function M.status()
    local result={}
    for k,w in pairs(windows) do
        result[k]={pinned=prefs[k].pinned,theme=prefs[k].theme,desiredVisible=prefs[k].visible,
            visible=w:isVisible(),level=w:level(),floatingLevel=levels.floating,
            position=position(k),ready=ready[k] or false}
    end
    return result
end
function M.show(kind)
    if windows[kind] then setVisible(kind,true);requestRefresh() end
end
function M.toggle(kind)
    if windows[kind] then setVisible(kind,not prefs[kind].visible) end
end
function M.toggleAll()
    local show=not(prefs.tasks.visible or prefs.habits.visible)
    for k in pairs(windows) do setVisible(k,show) end
    if show then requestRefresh() end
end
function M.reset()
    local r=hs.screen.primaryScreen():frame()
    for k,w in pairs(windows) do
        prefs[k].compact=false; prefs[k].pinned=true
        w:topLeft(clamp(k,r.x+r.w-sizes[k].w-22,r.y+(k=="tasks" and 20 or 318)))
        setVisible(k,true)
    end
end
hs.urlevent.bind("research-dashboard",function(_,params)
    local action=params.action
    if action=="refresh" then requestRefresh()
    elseif action=="toggle" then M.toggleAll()
    elseif action=="tasks" or action=="habits" then M.show(action)
    elseif action=="reset" then M.reset()
    elseif action=="pin" then
        local pin=not(prefs.tasks.pinned and prefs.habits.pinned)
        for k in pairs(windows) do prefs[k].pinned=pin;apply(k) end
    end
end)
M.timer=hs.timer.doEvery(3,requestRefresh)
M.screenWatcher=hs.screen.watcher.new(function()
    for k,w in pairs(windows) do local p=position(k);w:topLeft(clamp(k,p.x,p.y));save(k) end
end):start()
requestRefresh()
return M
