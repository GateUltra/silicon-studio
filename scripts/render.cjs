/* Deterministic render. No browser, network or synthesis. */
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const argv=process.argv.slice(2), dir=path.resolve(argv[0]||'.')
const file=n=>path.join(dir,n)
const opt=(name,d)=>argv.includes(name)?argv[argv.indexOf(name)+1]:d
let canvasLib
try{canvasLib=require(require.resolve('@napi-rs/canvas',{paths:[process.cwd(),__dirname]}))}
catch(e){console.error('Renderer needs @napi-rs/canvas. Install in the working directory or use NODE_PATH.');process.exit(2)}
if(argv[0]==='--doctor'){console.log('Canvas OK');process.exit(0)}
const target=path.resolve(argv[1]||'lesson.mp4')
const lesson=require(file('lesson.json')),timing=require(file('timing.json')),model=require(file('model.js'))
const diagram=require(file('diagram.js')),clock=require(file('clock.js'))
const skin=opt('--skin'),style=n=>skin&&fs.existsSync(path.resolve(skin,n))?path.resolve(skin,n):file(n)
const theme=require(style('theme.json')),frame=argv.includes('--diagram')?null:require(style('frame.js'))
const lang=opt('--lang',Object.keys(timing)[0]),cc=opt('--cc',lang),cues=timing[lang]
const plain=argv.includes('--diagram'),fps=Number(opt('--fps',24)),width=Number(opt('--width',plain?1200:1280))
if(!cues||!lesson.languages.includes(lang)||(!lesson.languages.includes(cc)&&cc!=='off'))throw Error('Unknown audio or captions')
if(!Number.isInteger(fps)||fps<1||fps>60||!Number.isInteger(width)||width<320||width>3840||width%2!==0)throw Error('Check fps and width')
const height=2*Math.round(width*(plain?.4:9/16)/2),scale=width/(plain?1200:1280)
const canvas=canvasLib.createCanvas(width,height),c=canvas.getContext('2d')
const duration=cues.at(-1).end
function paint(time){
 const {index,p}=clock.at(cues,time),beat=lesson.beats[index]
 const f={lesson,model,index,p,beat,theme,lang,cc:cc==='off'?null:cc}
 c.clearRect(0,0,width,height);c.save();c.scale(scale,scale)
 if(plain)diagram.draw(c,f)
 else frame.draw(c,f,diagram)
 c.restore()
}
async function main(){
 const png=target.toLowerCase().endsWith('.png'),seq=argv.includes('--sequence')
 if(fs.existsSync(target)&&!argv.includes('--replace'))throw Error('Destination exists. Choose a new path or add --replace for your own file.')
 if(plain&&!png&&!seq)throw Error('Use --diagram with a PNG or --sequence directory')
 if(seq&&!opt('--beat')&&!argv.includes('--all'))throw Error('Specify --beat id for a short sequence or --all for all beats')
 if(opt('--beat')&&!png&&!seq)throw Error('--beat is for PNG or --sequence')
 const cue=opt('--beat')?cues.find(c=>c.id===opt('--beat')):{start:0,end:duration}
 if(!cue)throw Error('Unknown beat')
 fs.mkdirSync(seq?target:path.dirname(target),{recursive:true})
 if(png){
    const t=Number(opt('--at',cue.start+.58*(cue.end-cue.start)))
    if(!Number.isFinite(t)||t<0||t>duration)throw Error('Invalid time')
    paint(t);fs.writeFileSync(target,canvas.toBuffer('image/png'));return
 }
 const n=Math.ceil((cue.end-cue.start)*fps)
 if(seq){
    for(let i=0;i<n;i++){
      paint(cue.start+i/fps)
      fs.writeFileSync(path.join(target,String(i).padStart(6,'0')+'.png'),canvas.toBuffer('image/png'))
    }
    fs.writeFileSync(path.join(target,'clip.json'),JSON.stringify({fps,start:cue.start,end:cue.end,frames:n,width,height,alpha:plain}))
    return
 }
 if(!target.toLowerCase().endsWith('.mp4'))throw Error('Expected .mp4')
 const proc=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-r',String(fps),'-i','pipe:0','-i',file(lang+'.mp3'),'-map','0:v','-map','1:a','-t',String(duration),'-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-c:a','aac','-b:a','112k','-movflags','+faststart',target],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const end=once(proc,'close')
 try{
   for(let i=0;i<n;i++){
     paint(i/fps)
     if(!proc.stdin.write(canvas.data()))await once(proc.stdin,'drain')
     if(i%(fps*60)===0)console.log(i/fps,'s /',duration,'s')
   }
 }finally{proc.stdin.end()}
 if((await end)[0]!==0)throw Error('ffmpeg failed')
 console.log('Wrote',target,n,'frames')
}
main().catch(e=>{console.error(e);process.exitCode=1})
