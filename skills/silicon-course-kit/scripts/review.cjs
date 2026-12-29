const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const assert=require('node:assert/strict')
const [root,qa]=process.argv.slice(2).map(p=>path.resolve(p))
const read=n=>JSON.parse(fs.readFileSync(path.join(root,n),'utf8'))
const info=read('module.json'),material=read('text/materials.json'),quiz=read('quiz.json')
const result={offline:true,steps:[],errors:[],missing:[]}
const stamp=n=>result.steps.push(n), url=n=>pathToFileURL(path.join(root,n.split('?')[0])).href+(n.includes('?')?'?'+n.split('?')[1]:'')
async function run(){
 const b=await browser()
 try{
  const ctx=await b.newContext({viewport:{width:1366,height:896},acceptDownloads:true,offline:true})
  const p=await ctx.newPage()
  p.setDefaultTimeout(12000)
  p.on('console',m=>{if(m.type()==='error'&&/NaN|attribute .+: Expected|<path>|<rect>|<svg>|Infinity|negative value/i.test(m.text()))result.errors.push(m.text().slice(0,155))})
  p.on('pageerror',e=>result.errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)result.errors.push(r.url())})
  p.on('requestfailed',req=>{if(req.failure().errorText.includes('FILE_NOT_FOUND'))result.missing.push(req.url())})
  const go=async s=>{await p.goto(url(s));await p.evaluate(()=>document.fonts.ready)}
  const shot=n=>p.screenshot({path:path.join(qa,n+'.png')})
  const check=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'horizontal overflow in '+p.url())
  for(const lang of ['en','zh']){
   await go('index.html?lang='+lang);await check()
   assert.ok(await p.locator('.heroart img').evaluate(el=>el.naturalWidth>0))
   if(lang==='zh')await shot('module')
   await go('notes.html?lang='+lang);await check()
   assert.equal(await p.locator('.cue').count(),read('text/script.json').book.length)
   await go('slides.html?lang='+lang);await check()
   await p.keyboard.press('ArrowRight')
   assert.equal(await p.locator('#count').textContent(),'02 / '+String(info.slides).padStart(2,'0'))
   await shot('deck-'+lang)
   if(info.film){
    await go('watch.html?lang='+lang);await check()
    await p.locator('[data-t]').last().click()
    await p.waitForFunction(()=>document.querySelector('video').readyState>=2&&!document.querySelector('video').paused)
    const r=await p.evaluate(()=>{const v=document.querySelector('video');return [v.videoWidth,v.duration,v.currentTime]})
    assert.ok(r[0]>=1280&&Math.abs(r[1]-info.seconds[lang==='en'?'cast':'zh'])<.11&&r[2]>0)
    await p.evaluate(()=>document.querySelector('video').pause())
   }
   stamp(lang+' course, guide, deck'+(info.film?', MP4 playback + seek':''))
  }
  const answer=async(q,bad)=>{
   if(q.type==='operate'){
    const sol=q.answer.solution
    if(!bad)await p.evaluate(vals=>{
     for(const el of document.querySelectorAll('input[type=range]')){
      el.value=vals[el.dataset.k];el.dispatchEvent(new Event('input',{bubbles:true}))
     }
    },sol)
    assert.ok(await p.locator('#board').evaluate(el=>el.children.length>1&&!el.innerHTML.includes('NaN')))
    if(!bad)await shot('hands-on')
   }else if(q.choices){
    const keys=Array.isArray(q.answer)?q.answer:[q.answer]
    for(const i of bad?[q.choices.findIndex((_,i)=>!keys.includes(i))]:keys)await p.locator('input[name=answer][value="'+i+'"]').check()
   }else await p.fill('#number',String(q.answer+(bad?100:0)))
   await p.locator('#submit').click()
   await p.locator('.response.'+(bad?'fail':'ok')).waitFor()
   await p.locator('#submit').click()
  }
  await go('quiz.html?lang=zh')
  for(const q of quiz)await answer(q,true)
  await p.locator('#retry').click()
  for(const [i,q] of quiz.entries()){
   if(i===1)await p.reload()
   await answer(q,false)
  }
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#download')])
  const report=JSON.parse(fs.readFileSync(await file.path(),'utf8'))
  assert.equal(report.score,quiz.length)
  assert.equal(report.attempts.length,quiz.length*2)
  result.quiz={positive:report.score,negative:report.attempts.filter(r=>!r.pass).length}
  stamp('quiz negative and positive, retries, reload, download')
  await p.click('#again')
  for(const [w,h] of [[390,844],[844,390],[320,680]]){
   await p.setViewportSize({width:w,height:h})
   for(const name of ['index','notes','slides','quiz','player/index',...(info.film?['watch']:[])]){
    await go(name+'.html?lang=zh');await check()
   }
   stamp('width '+w)
  }
  await p.setViewportSize({width:1366,height:896})
  await go('player/index.html?lang=en')
  result.captions=await p.evaluate(()=>{
   let checks=0
   for(let i=0;i<book[0].lines.length;i++){
    cc=i
    for(let j=0;j<book.length;j++){
     Studio.frame(times()[j]+.08)
     if(by('cc').textContent!==book[j].lines[i])throw Error('caption '+j+' / '+i)
     checks++
    }
   }
   return checks
  })
  const first=await p.evaluate(()=>gates[0].id)
  await go('player/index.html?lang=en&try='+first)
  await p.waitForTimeout(560)
  const grip=await p.locator('#view [data-grip]').first().boundingBox()
  await p.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await p.mouse.down()
  const to=await p.evaluate(([x,y])=>{const o=new DOMPoint(x,y).matrixTransform(view.getScreenCTM());return [o.x,o.y]},material.drag)
  await p.mouse.move(...to,{steps:12});await p.mouse.up()
  await p.waitForFunction(()=>locked&&comment?.pose===3&&coach.currentTime>.04)
  result.drag=await p.evaluate(()=>({values:task.values,seconds:coach.duration}))
  await p.waitForFunction(()=>mode==='film'&&!main.paused,null,{timeout:25000})
  stamp('real mouse, unshortened feedback, natural resume')
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.missing,[])
 }finally{await b.close()}
}
run().catch(e=>{result.errors.push(String(e.stack));console.error(e);process.exitCode=1}).finally(()=>fs.writeFileSync(path.join(qa,'study.json'),JSON.stringify(result,null,2)))
