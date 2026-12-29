const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const assert=require('node:assert/strict')
const [src,site,qa]=process.argv.slice(2).map(p=>path.resolve(p))
const actions=JSON.parse(fs.readFileSync(path.join(src,'qa.json'),'utf8'))
const dest=path.join(qa,'receipt.json')
if(fs.existsSync(dest))throw Error('Use a new QA directory')
fs.mkdirSync(qa,{recursive:true})
async function run(){
 const b=await browser()
 try{
  const p=await b.newPage({viewport:{width:1366,height:896},offline:true,acceptDownloads:true})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('console',m=>{if(m.type()==='error'&&/NaN|attribute .+: Expected|<path>|<rect>|<svg>|Infinity|negative value/i.test(m.text()))errors.push(m.text().slice(0,155))})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(path.join(site,'index.html')).href+'?view=challenge&case=3&lang=zh')
  await p.waitForFunction(()=>!!window.Studio)
  await p.evaluate(()=>{Impact.toggleIntro();by('landing').querySelector('[data-action=launch]').click()})
  for(let i=0;i<2;i++){
   const id=await p.evaluate(()=>task.spec.id)
   await p.click('#tools [data-lab="check"]')
   await p.waitForFunction(()=>task.error)
   for(const a of actions[id])await p.evaluate(a=>act(a),a)
   await p.waitForTimeout(450)
   await p.screenshot({path:path.join(qa,'accepted-'+i+'.png')})
   await p.click('#tools [data-lab="check"]')
   if(actions[id+':compare']){
    assert.ok(await p.evaluate(()=>task.compareNeeded))
    for(const a of actions[id+':compare'])await p.evaluate(a=>act(a),a)
    await p.click('#tools [data-lab="check"]')
   }
   if(await p.evaluate(()=>locked))break
   assert.notEqual(await p.evaluate(()=>task.spec.id),id)
  }
  await p.waitForFunction(()=>task.won,null,{timeout:25000})
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-lab="report"]')])
  const record=JSON.parse(fs.readFileSync(await dl.path(),'utf8'))
  assert.ok(record.trials.some(t=>!t.pass)&&record.trials.at(-1).pass)
  assert.ok(record.checks.filter(r=>r[2]!==null).every(r=>r[2]===true))
  assert.deepEqual(errors,[])
  fs.writeFileSync(dest,JSON.stringify(record,null,2))
  console.log('Exported',record.course,record.activity,record.trials.length)
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
