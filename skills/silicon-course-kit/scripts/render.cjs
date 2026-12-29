const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
const {spawn,spawnSync}=require('child_process'),{once}=require('events')
const [dir,file,voice='cast',frames='24',begin='0',duration]=process.argv.slice(2)
const fps=Number(frames),start=Number(begin)
if(!file||fs.existsSync(file)||!(fps>0&&fps<=60&&start>=0)||duration!=null&&!(+duration>0))throw Error('Usage: node render.cjs SITE NEW.mp4 [cast|zh|gb|us|ind] [fps] [startSeconds] [durationSeconds]')
const url=pathToFileURL(path.resolve(dir,'index.html')).href
async function run(){
 const b=await browser()
 let child,err,partial=path.resolve(file+'.partial.mp4')
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
 p.on('console',m=>{if(m.type()==='error'&&/NaN|attribute .+: Expected|<path>|<rect>|<svg>|Infinity|negative value/i.test(m.text()))err=new Error(m.text())})
 p.on('pageerror',e=>err=e)
 await p.goto(url+(voice==='zh'?'?lang=zh':'?lang=en'))
 await p.addStyleTag({content:
 'body{margin:0;padding:0;background:#fffdf5}body>header,main>.intro,aside,footer,#courseNav,#cover,#transport,#try,#wide,#browse,#menu,.portrait-crop+*,#portrait>i:last-child:not(.portrait-crop){display:none!important}main.wrap,.columns{width:1280px;max-width:none;margin:0;padding:0;display:block}.player{width:1280px!important;height:720px;border:none;border-radius:0;box-shadow:none}.stage{height:594px!important;display:flex;flex-direction:column;justify-content:center}.bar{height:60px;padding:15px 42px 0;min-height:60px;transform:translateY(12px)}#portrait:after{display:none!important}#portrait:before{display:none!important}.bar h2{font-size:26px}#view{width:1280px}#player .mentor{height:126px;min-height:126px;margin:0}#cc{font-size:23px;line-height:1.24}#who{font-size:16px}#portrait,#portrait .portrait-crop{height:114px;width:114px}*{transition:none!important;animation:none!important}'})
 const data=await p.evaluate(async voice=>{
   if(!tracks[voice])throw Error('Missing audio track '+voice)
   changeVoice(voice,true);cc=voice==='zh'?1:0
   by('fig').textContent=course.code
   await document.fonts.ready
   if(course.art)await new Promise((ok,no)=>{let m=new Image();m.onload=ok;m.onerror=no;m.src='mentors.png'})
   const pictures=new Set(course.mentors.flatMap(m=>m.portraits||[]))
   await Promise.all([...pictures].map(async f=>{const image=new Image();image.src='pack-assets/'+f;await image.decode()}))
   return {end:length(),silent:!!tracks[voice].silent}
 },voice)
 await p.evaluate(async()=>{await document.fonts.ready; document.body.classList.add("filmPrint")})
 const secs=Math.min(duration?Number(duration):data.end,data.end-start)
 if(!(secs>0))throw Error('Invalid clip range')
 const audio=path.join(dir,'audio',voice+(data.silent?'.wav':'.mp3'))
 const count=Math.ceil(secs*fps)
 if(fs.existsSync(partial))throw Error('Partial exists. Use a new export name.')
 child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-ss',String(start),'-i',audio,'-map','0:v','-map','1:a','-t',String(secs),'-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-threads','3','-c:a','aac','-b:a','128k','-movflags','+faststart',partial],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const result=new Promise(resolve=>{child.on('close',resolve);child.on('error',e=>{err=e;resolve(-1)})})
 child.stdin.on('error',e=>err=e)
 const session=await p.context().newCDPSession(p)
 let captured
 for(let i=0;i<count;i++){
   if(err)throw err
   const repeat=await p.evaluate(t=>{Studio.frame(t);if(by('cc').getBoundingClientRect().bottom>720.1)throw Error('Subtitle overflow '+t);by('fig').textContent=course.code+'   /   '+by('fig').textContent
    // Only reuse identical, static SVG shots. Canvas effects are sampled every frame.
    const sig=by('movie').hidden&&!view.querySelector('canvas')?Math.floor(phase(t))+'|'+view.innerHTML:null
    const same=sig!==null&&sig===window.__lastFilm;window.__lastFilm=sig;return same
   },start+i/fps)
   if(!repeat||!captured){
    const shot=await session.send('Page.captureScreenshot',{format:'jpeg',quality:94,optimizeForSpeed:true,fromSurface:true})
    captured=Buffer.from(shot.data,'base64')
   }
   if(!child.stdin.write(captured))await Promise.race([once(child.stdin,'drain'),result])
   if(i&&!(i%(fps*30)))console.log(i+'/'+count)
 }
 child.stdin.end()
 if(await result!==0||err)throw err||Error('FFmpeg failed')
 const check=spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_type,duration,width,height','-of','json',partial],{encoding:'utf8',windowsHide:true})
 if(check.status!==0)throw Error('ffprobe failed')
 const streams=JSON.parse(check.stdout).streams
 if(streams.length!==2||streams.some(s=>Math.abs(Number(s.duration)-secs)>1/fps+.1))throw Error('A/V duration mismatch')
 fs.renameSync(partial,file);console.log(file,voice,count,streams)
 }finally{if(child&&child.exitCode===null)child.kill();await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
