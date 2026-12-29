const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const dest=path.resolve(process.argv[2]),dir=path.join(dest,'figures'),assert=require('node:assert/strict')
const url=n=>pathToFileURL(path.join(dest,n)).href
const meta=JSON.parse(fs.readFileSync(path.join(dest,'text/materials.json'),'utf8'))
async function exportDeck(){
 fs.mkdirSync(dir)
 const b=await browser()
 try{
  const p=await b.newPage({viewport:{width:1450,height:960},deviceScaleFactor:1.5})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error'&&/NaN|attribute .+: Expected|<path>|<rect>|<svg>|Infinity|negative value/i.test(m.text()))errors.push(m.text().slice(0,155))})
  p.on('pageerror',e=>errors.push(e.message));await p.context().setOffline(true)
  for(const lang of ['en','zh']){
   await p.goto(url('player/index.html')+'?lang='+lang)
   await p.addStyleTag({content:'body header,main .intro,aside,#cover,footer,.bar,#transport{display:none!important}main.wrap,.columns,.player{width:1112px!important;max-width:none!important;padding:0!important;margin:0!important;display:block!important}*{animation:none!important;transition:none!important}'})
   await p.evaluate(async()=>{await document.fonts.ready})
   for(const [i,frame] of meta.slides.entries()){
    await p.evaluate(t=>Studio.frame(tickAt(t)),frame.beat)
    await p.locator('.surface').screenshot({path:path.join(dir,String(i+1).padStart(2,'0')+'-'+lang+'.png')})
   }
   await p.goto(url('slides.html')+'?lang='+lang)
   await p.emulateMedia({media:'print'})
   const result=await p.evaluate(async()=>{
    await Promise.all(Array.from(document.images,i=>i.decode()));await document.fonts.ready
    return Array.from(document.querySelectorAll('.sheet'),el=>({top:el.querySelector('img').getBoundingClientRect().bottom,limit:el.querySelector('.argument').getBoundingClientRect().top,w:el.scrollWidth}))
   })
   assert.equal(result.length,meta.slides.length)
   for(const [i,r] of result.entries())assert.ok(r.top<=r.limit+2&&r.w<=1281,'Slide overlap '+i+' '+lang+' '+JSON.stringify(r))
   await p.pdf({path:path.join(dest,'slides.'+lang+'.pdf'),preferCSSPageSize:true,printBackground:true})
   await p.emulateMedia({media:'screen'})
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
}
exportDeck().catch(e=>{console.error(e);process.exitCode=1})
