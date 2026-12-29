const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[path.resolve(__dirname,'../skills/silicon-course-kit'),process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const assert=require('node:assert/strict')
async function main(){
 const b=await browser(),out=process.argv[2],errors=[]
 try{
 if(out)fs.mkdirSync(out,{recursive:true})
 for(const [width,height] of [[1440,1000],[844,390],[390,844]]){
 const page=await b.newPage({viewport:{width,height}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>errors.push(r.url()))
 await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href)
 await page.evaluate(()=>document.fonts.ready)
 const shot=async id=>out&&page.screenshot({path:path.join(out,id+'-'+width+'.png'),fullPage:id==='all'})
 await shot('start')
 assert.equal(await page.locator('.portrait').count(),16)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.click('[data-tier=lite]')
 assert.deepEqual(JSON.parse(await page.evaluate(()=>config())),{edition:'lite',packs:[]})
 await page.fill('#tune','4')
 assert.match(await page.innerText('#current'),/ 0 ps/)
 await page.click('[data-tier=signature]')
 await page.click('[data-key=euler]')
 await page.click('[data-key=conway]')
 await page.click('input[value=voice]')
 const saved=page.waitForEvent('download')
 await page.click('#save')
 const cfg=JSON.parse(fs.readFileSync(await(await saved).path(),'utf8'))
 assert.deepEqual(cfg.team,['euler','conway']);assert(!cfg.packs.includes('voice'))
 await page.click('#advanced');assert.equal(JSON.parse(await page.innerText('dialog pre')).motion,'atlas');await page.click('#close')
 if(width===1440)await shot('all')
 await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('Studio interface verified at 1440 × 1000, 844 × 390, 390 × 844')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
