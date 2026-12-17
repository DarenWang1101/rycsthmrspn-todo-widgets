const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const root=path.join(__dirname,'..'), temp=fs.mkdtempSync(path.join(os.tmpdir(),'dash-ui-'));
const env={...process.env,RESEARCH_DASHBOARD_DATA:temp};
const cli=(...args)=>JSON.parse(cp.execFileSync('python3',[path.join(root,'store.py'),...args],{env,encoding:'utf8'}));
(async()=>{
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
  let week=0;const prefs={pinned:true,compact:false,theme:'dark'};
  const errors=[];
  async function make(kind,size){
   const page=await browser.newPage({viewport:size});
   page.on('pageerror',e=>errors.push(e.message));
   await page.exposeFunction('native',async msg=>{
    if(msg.action==='mutate'){try{cli(msg.cmd,...msg.args);await page.evaluate(()=>dashboardResult(true,''));}catch(e){await page.evaluate(()=>dashboardResult(false,'Backend error'));}}
    if(msg.action==='week')week=msg.offset;
    if(msg.action==='pin')prefs.pinned=!prefs.pinned;
    if(msg.action==='compact')prefs.compact=!prefs.compact;
    if(msg.action==='theme')prefs.theme=prefs.theme==='dark'?'light':'dark';
    await page.evaluate(({data,prefs})=>{dashboardReceive(data);dashboardPrefs(prefs)},{data:cli('snapshot',week),prefs});
   });
   let html=fs.readFileSync(path.join(root,'widget.html'),'utf8').replace('__KIND__',kind);
   html=html.replace('<script>','<script>window.webkit={messageHandlers:{dashboard:{postMessage:m=>window.native(m)}}};\n');
   await page.setContent(html);
   await page.waitForFunction(()=>document.querySelector('#count').textContent.includes('/'));
   return page;
  }
  const page=await make('tasks',{width:310,height:278});
  await page.getByRole('button',{name:'Add',exact:true}).click();
  await page.locator('#entry').fill('Read 日本語 paper');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await page.getByText('Read 日本語 paper',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Complete Read 日本語 paper'}).click();
  await page.getByRole('button',{name:'Reopen Read 日本語 paper'}).waitFor();
  await page.getByRole('button',{name:'Edit Read 日本語 paper'}).click();
  await page.locator('#entry').fill('Revise draft');
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await page.getByText('Revise draft',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Toggle pin'}).click();
  await page.waitForFunction(()=>document.querySelector('#pin').getAttribute('aria-pressed')==='false');
  await page.getByRole('button',{name:'Toggle light/dark'}).click();
  await page.waitForFunction(()=>document.body.classList.contains('light'));
  await page.getByRole('button',{name:'Toggle light/dark'}).click();
  await page.waitForFunction(()=>!document.body.classList.contains('light'));
  await page.getByRole('button',{name:'Collapse',exact:true}).click();
  await page.waitForFunction(()=>document.body.classList.contains('compact'));
  await page.getByRole('button',{name:'Expand',exact:true}).click();
  await page.waitForFunction(()=>!document.body.classList.contains('compact'));
  for(const t of ['Run analysis','Read a paper','整理研究ノート'])cli('add-task',t);
  await page.evaluate(s=>dashboardReceive(s),cli('snapshot',0));
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'today.png')});
  const h=await make('habits',{width:440,height:250});
  for(const title of ['Coding','Writing','Reading','Exercise']){
   await h.getByRole('button',{name:'Add',exact:true}).click();
   await h.locator('#entry').fill(title);
   await h.getByRole('button',{name:'Save',exact:true}).click();
   await h.getByText(title,{exact:true}).waitFor();
  }
  const day=cli('snapshot',0).today;
  await h.getByRole('button',{name:'Coding · '+day}).click();
  await h.waitForFunction(d=>document.querySelector('[aria-label="Coding · '+d+'"]').getAttribute('aria-pressed')==='true',day);
  await h.getByRole('button',{name:'Previous week'}).click();
  await h.waitForFunction(()=>!document.querySelector('#next').disabled);
  await h.getByRole('button',{name:'This week'}).click();
  await h.waitForFunction(()=>document.querySelector('#next').disabled);
  if(process.env.SCREENSHOT_DIR)await h.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'habits.png')});
  await h.getByRole('button',{name:'Manage habits'}).click();
  await h.getByRole('button',{name:'Edit Writing'}).click();
  await h.locator('#entry').fill('Writing papers');
  await h.getByRole('button',{name:'Save',exact:true}).click();
  await h.getByText('Writing papers',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: browser tasks, editing, completion, pin, theme, collapse, habit log, week navigation and management using real SQLite backend.');
 }finally{if(browser)await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
