const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[path.resolve(__dirname,'../skills/silicon-course-kit'),process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const assert=require('node:assert/strict')
async function run(){
 const [dir,out]=process.argv.slice(2),base=pathToFileURL(path.resolve(dir,'index.html')).href
 const b=await browser(),errors=[],result=[]
 try{
 const capture=async(p,name)=>out&&p.screenshot({path:path.join(out,name+'.png')})
 if(out)fs.mkdirSync(out,{recursive:true})
 for(const [width,height,lang] of [[1260,830,'zh'],[844,390,'en'],[390,844,'zh']]){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<900})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>{if(!r.url().endsWith('.mp3')&&!r.url().endsWith('.wav'))errors.push(r.url())})
  await p.goto(base+'?lang='+lang)
  const wire=await p.evaluate(async()=>{
   await document.fonts.ready
   const report={packs:course.studio?.packs||[],mentors:course.mentors.map(m=>m.name[0]),images:0}
   for(const m of course.mentors)for(const f of m.portraits||[]){const i=new Image;i.src='pack-assets/'+f;await i.decode();report.images++}
   const frame=book.findIndex(x=>x.lens==='probe'||x.lens==='scan')
   Studio.frame(tickAt((frame<0?2:frame)+.5))
   report.lens=!!document.querySelector('#view [data-scope]')
   return report
  })
  await capture(p,'scope-'+width)
  await p.evaluate(()=>{enter('challenge',2,false,true);coach.pause()})
  await p.waitForSelector('#tools button')
  await p.waitForTimeout(520)
  await capture(p,'bench-'+width)
  const visible=await p.evaluate(()=>({s:!!document.querySelector('.ss-lens'),e:!!document.querySelector('.ss-eco'),overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth)}))
  assert.equal(visible.s,wire.packs.includes('laboratory'))
  const expected=await p.evaluate(()=>Object.values(task.spec.vars).some(q=>Object.values(task.spec.vars).reduce((k,r)=>k*(r[1]-r[0]+1),1)/(q[1]-q[0]+1)<=20000))
  assert.equal(visible.e,wire.packs.includes('pedagogy')&&expected)
  if(visible.s){
   const initial=await p.evaluate(()=>({...task.values}))
   await p.locator('.ss-lens').click({timeout:5000})
   await p.locator('.ss-sweep button[data-n][aria-pressed=false]').first().click({timeout:5000})
   const file=p.waitForEvent('download',{timeout:5000})
   await p.locator('[data-op=export]').click()
   const data=JSON.parse(fs.readFileSync(await(await file).path(),'utf8'))
   assert.ok(data.window.length>1);assert.deepEqual(data.A,initial)
   await capture(p,'sweep-'+width)
   assert.deepEqual(await p.evaluate(()=>task.values),initial)
   await p.locator('[data-op=apply]').click()
   assert.deepEqual(await p.evaluate(()=>task.values),data.B)
   await p.evaluate(()=>act('undo'))
   assert.deepEqual(await p.evaluate(()=>task.values),initial)
  }
  if(visible.e){
   await p.locator('.ss-eco').click({timeout:5000})
   await p.locator('[data-op=no]').click({timeout:5000})
   const verdict=await p.locator('.ss-change article b').innerText()
   const [n,total]=verdict.match(/\d+/g).map(Number)
   assert(n<=total&&total>=1)
   const expected=await p.evaluate(()=>{
    const s=task.spec,keys=Object.keys(s.vars),locked=document.querySelector('.ss-change option:checked').text,fix=+document.querySelector('.ss-change input').value
    let states=[{}]
    for(const k of keys){const [a,b]=s.vars[k];states=states.flatMap(v=>(k===locked?[fix]:Array.from({length:b-a+1},(_,i)=>i+a)).map(x=>({...v,[k]:x})))}
    return [states.filter(v=>Outcome.pass(Outcome.rows(s,v))).length,states.length]
   })
   assert.deepEqual([n,total],expected)
   await capture(p,'change-'+width)
   await p.locator('[data-op=close]').click()
  }
  result.push({width,height,lang,...wire,...visible})
  await p.close()
 }
 assert.deepEqual(errors,[])
 if(out)fs.writeFileSync(path.join(out,'pack-checks.json'),JSON.stringify(result,null,2))
 console.log(JSON.stringify(result))
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
