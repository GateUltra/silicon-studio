const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const assert=require('assert/strict'),{createHash}=require('crypto')
const [site,output,cases]=process.argv.slice(2)
if(!site||!output)throw Error('Usage: node probe.cjs SITE QA [qa.json]')
const solutions=cases?JSON.parse(fs.readFileSync(cases,'utf8').replace(/^\ufeff/,'')):null
const url=pathToFileURL(path.resolve(site,'index.html')).href
const dest=path.resolve(output)
if(fs.existsSync(dest))throw Error('Use a new evidence directory')
fs.mkdirSync(dest,{recursive:true})
const report={test:'Silicon Course Kit',mode:solutions?'with solutions':'smoke only',checks:[],errors:[]}
const pass=s=>report.checks.push(s),info=m=>console.log(path.basename(site),m)
const pause=ms=>new Promise(r=>setTimeout(r,ms))
function monitor(p){
 p.on('console',m=>{if(m.type()==='error'&&/NaN|attribute .+: Expected|<path>|<rect>|<svg>|Infinity|negative value/i.test(m.text()))report.errors.push(m.text().slice(0,155))})
 p.on('pageerror',e=>{if(report.errors.length<6)report.errors.push(e.stack?.slice(0,400)||e.message)})
 p.on('requestfailed',r=>{if(!['net::ERR_ABORTED','net::ERR_FAILED'].includes(r.failure()?.errorText))report.errors.push(r.url()+' '+r.failure()?.errorText)})
 p.setDefaultTimeout(6000)
}
async function run(){
 const b=await browser()
 try{
 const p=await b.newPage({viewport:{width:1366,height:860}})
 monitor(p)
 const ui=sel=>p.locator(sel).first(),click=sel=>ui(sel).click(),shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:path.join(dest,name+'.png')})}
 const go=async suffix=>{await p.goto(url+suffix);await p.waitForFunction(()=>!!window.Studio)}
 const evaluate=expr=>p.evaluate(expr)
 const until=expr=>p.waitForFunction(expr)
 const fastEnd=async()=>{
   if(await evaluate(()=>!!coach.getAttribute('src')&&!!coach.onended)){
     await until(()=>coach.error||coach.readyState>=2)
     await evaluate(()=>{if(coach.error)throw Error('coach audio failed');coach.currentTime=Math.max(0,coach.duration-.18)})
   }
 }
 await go('')
 const meta=await evaluate(()=>({n:book.length,gates:gates.map(g=>g.id),practice:course.practice.map(g=>g.id),levels:course.levels.map(g=>g.id),tracks:Object.keys(tracks),draft:course.draft,spoken:!tracks.cast.silent,langs:book[0].lines.length}))
 report.course=meta
 await pause(360);await shot('opening')
 await evaluate(()=>{
   for(let i=0;i<book.length;i++){
    Studio.frame(times()[i]+.25*(times()[i+1]-times()[i]))
    if(!by('cc').textContent||view.innerHTML.includes('NaN')||(by('movie').hidden&&!view.children.length))throw Error('Broken beat '+i)
    if(Studio.state.actor!==book[i].s)throw Error('Speaker '+i)
   }
   Studio.frame(length()*.42)
 })
 pass(meta.n+' frames and cast assignments')
 await shot('lesson')
 await click('#portrait');await click('#bio summary');await until(()=>by('bio').querySelector('details').open);await click('#close')
 pass('mentor profile and expandable bibliography')
 for(const track of meta.tracks){
  await click('#voice');await click('[data-action="choose:voice:'+track+'"]')
  await evaluate(()=>{main.currentTime=1;return main.play()})
  await p.waitForFunction(k=>v===k&&main.currentTime>1.05&&main.readyState>=2,track)
  await evaluate(()=>main.pause())
  pass('audio clock '+track)
 }
 await go('?lang=en')
 await click('#voice');await click('[data-action="choose:voice:cast"]')
 await evaluate(()=>Studio.seek(stopAt(0)-.3,true))
 await until(()=>mode==='lab'&&task.i===0)
 await click('#captions');await click('[data-action="choose:captions:-1"]')
 await until(()=>by('cc').hidden&&!by('instruction').hidden)
 await click('#captions');await click('[data-action="choose:captions:1"]')
 await until(()=>!by('cc').hidden&&by('cc').textContent===course.replies[taskID()].lines[1])
 await click('#captions');await click('[data-action="choose:captions:0"]')
 pass('timed stop and live CC off/zh/en')
 await until(()=>!by('instruction').hidden&&by('instruction').innerText.includes(txt(task.spec.goal)))
 await shot('question')
 const solve=async(id,mode)=>{
   const actions=solutions[id]
   assert.ok(Array.isArray(actions)&&actions.length,'Missing QA actions for '+id)
   await evaluate(()=>{if(view.innerHTML.includes('NaN'))throw Error('Invalid activity SVG '+task.spec.id)})
   await click('#tools [data-lab=check]')
   assert.equal(await evaluate(()=>!!task?.won||locked||comment?.pose===3),false,'Starts solved: '+id)
   if(id===meta.levels[2])await shot('expert-rejected')
   await p.evaluate(actions=>{for(const a of actions)act(a)},actions)
   const results=await evaluate(()=>measure(task.spec,task.values))
   assert.ok(results.length&&results.filter(row=>row[2]!==null).every(row=>row[2]===true),id+' '+JSON.stringify(results))
   await click('#tools [data-lab=check]')
   if(solutions[id+':compare']){
    assert.ok(await evaluate(()=>task.compareNeeded&&!task.won),'A failed trial cannot count as a passing design')
    await click('#tools [data-lab=check]')
    assert.ok(await evaluate(()=>task.compareNeeded&&!task.won),'A duplicate cannot count twice')
    await p.evaluate(actions=>{for(const a of actions)act(a)},solutions[id+':compare'])
    await click('#tools [data-lab=check]')
    pass('two different passing designs '+id)
   }
   const extra=await evaluate(()=>task.spec.id)
   if(extra!==id){
    pass('approved nominal revision '+id+' opens '+extra)
    return solve(extra,mode)
   }
   if(meta.spoken){
    await until(()=>coach.error||coach.currentTime>0&&coach.readyState>=2)
    assert.ok(await evaluate(()=>!coach.error&&coach.src.includes(tracks[v].msg[task.spec.ok])))
    await fastEnd()
   }
   if(mode==='lab')await until(()=>mode==='film'&&!main.paused)
   else await until(()=>task.won)
   pass(mode+' '+id+' negative, solution, review')
 }
 if(solutions){
   for(const [i,id] of meta.gates.entries()){
    if(i>0){await p.evaluate(i=>Studio.seek(stopAt(i)-.18,true),i);await p.waitForFunction(i=>mode==='lab'&&task.i===i,i)}
    await solve(id,'lab')
   }
   await evaluate(()=>{main.pause();by('pause').checked=false;Studio.seek(stopAt(0)-.15,true)})
   await until(()=>progress>stopAt(0)+.15)
   assert.equal(await evaluate(()=>mode),'film')
   pass('continuous playback through activity')
   for(const [i,id] of meta.practice.entries()){
    await p.evaluate(i=>enter('practice',i),i);await solve(id,'practice')
   }
 }
 async function moving(sel,label){
  const snap=async()=>createHash('sha256').update(await ui(sel).screenshot()).digest('hex')
  await until(()=>document.querySelector('#closingScene,#summit,#districtScene')?.width>10)
  const a=await snap();await pause(340);const c=await snap()
  assert.notEqual(a,c,label+' canvas static')
  pass(label+' autoplay')
  await click('.introBtn');await pause(180);await shot(label)
 }
 await go('')
 await evaluate(()=>Studio.seek(length()-.3,true))
 await until(()=>ended)
 await moving('#closingScene','ending')
 await click('#end [data-action=challenge]');await moving('#districtScene','entrance')
 await click('#landing [data-action=level0]');await until(()=>task?.i===0)
 if(solutions){
  await solve(meta.levels[0],'challenge');await click('#tools [data-action=level1]')
  await solve(meta.levels[1],'challenge');await click('#tools [data-action=level2]')
 }else await click('[data-action=level2]')
 await moving('#summit','final-entry')
 await click('[data-action=launch]')
 await until(()=>task.i===2&&!task.briefing)
 await pause(480);await shot('expert')
 await click('#compass button');await until(()=>task.hint===1)
 const clue=await evaluate(()=>task.clue)
 await click('#compass button');await until(()=>task.hint===2)
 assert.notEqual(clue,await evaluate(()=>task.clue))
 await shot('expert-hints')
 pass('two levels of mentor hints')
 if(await evaluate(()=>!!course.given)){
  await click('#tools [data-action=reference]')
  await until(()=>document.querySelector('#personDialog[open] .dataGrid .present'))
  await shot('reference');await click('#close');await until(()=>!by('personDialog').open)
  pass('lab reference and local alternatives')
 }
 await click('.console summary');await ui('#cmd').fill('se');await ui('#cmd').press('Tab')
 assert.match(await ui('#cmd').inputValue(),/^set /)
 pass('command completion')
 if(solutions){
  await solve(meta.levels[2],'challenge')
  assert.equal(await evaluate(()=>document.querySelectorAll('.districtProgress i.cleared').length),3)
  await click('#tools [data-action=victory]')
  await go('?view=challenge')
  assert.equal(await evaluate(()=>document.querySelectorAll('.districtProgress i.cleared').length),0)
  assert.equal(await evaluate(()=>JSON.parse(read('earned')).length),3)
  assert.equal(await ui('#landing .amber').getAttribute('data-action'),'level0')
  pass('round resets, badges persist, first stage offered')
 }
 for(const [width,height,name] of [[390,844,'phone'],[844,390,'landscape']]){
  const m=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1})
  monitor(m)
  await m.goto(url+'?lang=zh&view=challenge&case=3')
  await m.waitForFunction(()=>!!window.Studio)
  await m.evaluate(()=>{Impact.toggleIntro();by('landing').querySelector('[data-action=launch]').click()})
  await m.waitForTimeout(500)
  await m.screenshot({path:path.join(dest,name+'.png')})
  assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&view.getBoundingClientRect().height>100))
  await m.locator('#growMap').tap()
  await m.locator('#fitMap').tap()
  await m.locator('#tools [data-lab=check]').tap()
  assert.ok(await m.evaluate(()=>task.error))
  pass(name+' viewport, touch zoom, fit and submit')
  await m.close()
 }
 }finally{await b.close()}
}
run().catch(e=>report.errors.push(e.stack?.slice(0,1000)||String(e))).finally(()=>{
 report.ok=!report.errors.length
 fs.writeFileSync(path.join(dest,'result.json'),JSON.stringify(report,null,2))
 info([report.ok,report.checks.length,report.errors])
 if(!report.ok)process.exitCode=1
})
