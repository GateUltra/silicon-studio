const path=require("path"),fs=require("fs"),{pathToFileURL}=require("url")
const {chromium}=require(require.resolve("playwright",{paths:[__dirname,process.cwd(),path.resolve(process.execPath,"../../node_modules")]}))
async function browser(){let exe=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));return chromium.launch({executablePath:exe,headless:true,args:['--disable-background-networking','--autoplay-policy=no-user-gesture-required','--mute-audio']})}
// Test the image that students operate. Grade-only tests cannot see broken SVG paths.
const [dir,oracle,dest]=process.argv.slice(2),ref=JSON.parse(fs.readFileSync(oracle,'utf8').replace(/^\uFEFF/,''))
const result={languages:[],errors:[]}
async function run(){
 const b=await browser()
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:896}})
  const error=m=>{if(result.errors.length<8)result.errors.push(m.slice(0,200))}
  p.on('pageerror',e=>error(e.message))
  p.on('console',m=>{if(m.type()==='error'&&/NaN|attribute .+: Expected|Infinity|negative value/i.test(m.text()))error(m.text())})
  for(const lang of ['zh','en']){
   await p.goto(pathToFileURL(path.resolve(dir,'index.html')).href+'?lang='+lang)
   await p.evaluate(()=>document.fonts.ready)
   result.languages.push(await p.evaluate(({ref,lang})=>{
    const out={lang,frames:0,states:0,activities:0,multiple:0,goals:0}
    function ok(pass,msg){if(!pass)throw Error(msg)}
    function inspect(id,svg,live=false){
     ok(svg&&!/NaN|Infinity|undefined|null(?:px|%|")/.test(svg),id+' invalid coordinate or missing label in '+lang)
     if(!live)return
     ok(view.querySelectorAll('rect,path,polygon,ellipse,line,circle').length>2,id+' empty drawing')
     const rect=view.getBoundingClientRect()
     ok(rect.width>50&&rect.height>50&&getComputedStyle(view).visibility!=='hidden',id+' missing board')
     for(const grip of view.querySelectorAll('[data-grip]')){
      const r=grip.getBoundingClientRect()
      ok(r.width>=1&&r.height>=1&&r.right>rect.left&&r.left<rect.right&&r.bottom>rect.top&&r.top<rect.bottom,id+' off-board control '+grip.dataset.grip)
     }
     const exp=task.spec.visible
     if(exp)for(const [key,n] of Object.entries(exp)){
      const matching=[...view.querySelectorAll('[data-'+key+']')].filter(el=>{
       const r=el.getBoundingClientRect()
       return r.width+r.height>0&&r.right>rect.left&&r.left<rect.right&&r.bottom>rect.top&&r.top<rect.bottom
      })
      ok(matching.length===n,id+' expects '+n+' visible '+key+', found '+matching.length)
     }
    }
    for(let n=0;n<book.length;n++)for(const f of [.08,.54,.96]){
     Studio.frame(tickAt(n+f))
     if(by('movie').hidden)inspect('beat '+n,view.innerHTML)
     out.frames++
    }
    muted=true
    for(const s of exercises){
     const stat=ref.activities[s.id],z=make(s)
     z.mode=gates.includes(s)?'lab':course.practice.includes(s)?'practice':'challenge'
     z.i=z.mode==='lab'?gates.indexOf(s):z.mode==='practice'?course.practice.indexOf(s):Math.max(0,course.levels.indexOf(s))
     z.advanced=z.mode==='challenge'
     const sample=v=>{
      inspect(s.id,Lab.art({...z,values:v},null,0,0));out.states++
     }
     sample(z.values)
     for(const v of [...stat.examples,stat.closest,stat.trap].filter(Boolean))sample(v)
     if(stat.size<=256){
      const keys=Object.keys(s.vars)
      for(let j=0;j<stat.size;j++){
       let v={},t=j
       for(const k of keys){let [a,b]=s.vars[k],n=b-a+1;v[k]=a+t%n;t=Math.floor(t/n)}
       sample(v)
      }
     }
     stopVoice();mode=z.mode;task=z;player.className='player active '+mode
     sidebar();paint(true);inspect(s.id,view.innerHTML,true)
     if(z.mode==='lab'){
      for(const sub of [0,1,-1]){
       cc=sub;paint(true)
       ok(!by('instruction').hidden&&by('instruction').innerText.includes(txt(s.goal)),s.id+' hidden objective with captions '+cc)
       out.goals++
      }
      cc=+zh
     }
     for(const v of stat.examples.slice(0,2)){
      z.values={...v};paint(true);inspect(s.id,view.innerHTML,true)
      if(z.advanced&&s.compare)z.trials=[{id:s.id,design:s.compareValid?stat.examples.find(x=>!Outcome.same(x,v)):initial(s),pass:!!s.compareValid}]
      const copy=structuredClone(z)
      const reply=Lab.act(copy,'check')
      ok(reply?.[1]||reply?.[2],s.id+' UI rejected valid solution')
      if(s.follow&&s.carry!==false&&Object.keys(copy.values).every(k=>Object.hasOwn(v,k))){
       for(const k of Object.keys(copy.values))ok(v[k]===copy.values[k],s.id+' dropped '+k+' on follow-up')
      }
      const text=Outcome.reading(s,v)
      ok(text&&!/NaN|undefined/.test(text),s.id+' invalid feedback')
      if(z.mode==='lab'){
       comment={pose:3,id:s.ok};paint(true)
       ok(by('instruction').textContent.includes(text),s.id+' feedback did not include current readings')
       comment=null
      }
     }
     if(stat.examples.length>1)out.multiple++
     z.values=initial(s);z.hint=1;z.clue=s.hints[0]
     paint(true);inspect(s.id+' after hint',view.innerHTML,true)
     z.hint=0;paint(true);inspect(s.id+' reset',view.innerHTML,true)
     out.activities++
    }
    const last=ref.activities[course.levels[2].id]
    if(course.signoff)ok(course.signoff.exhaustive===last.exhaustive&&(!last.exhaustive||course.signoff.checked===last.checked&&course.signoff.accepted===last.accepted),'Wrong entry statistics')
    return out
   },{ref,lang}))
  }
  const test=await p.evaluate(()=>course.firstDrag?{at:course.firstDrag,key:gates[0].id}:null)
  if(test){
   await p.goto(pathToFileURL(path.resolve(dir,'index.html')).href+'?lang=en&try='+encodeURIComponent(test.key))
   await p.waitForFunction(()=>!!task?.spec)
   await p.evaluate(()=>{muted=true;stopVoice()})
   const rail=p.locator('#view [data-rail]').first()
   if(await rail.count()){
    const r=await rail.boundingBox(),key=await rail.getAttribute('data-grip')
    await p.mouse.click(r.x+r.width-5,r.y+r.height/2)
    const changed=await p.evaluate(k=>task?.values[k]===task?.spec.vars[k][1]||locked,key)
    if(!changed)throw Error('Inactive register for '+key)
    result.rail=key
    await p.reload();await p.waitForFunction(()=>!!task?.spec)
    await p.evaluate(()=>{muted=true;stopVoice()})
   }
   const grip=await p.locator('#view [data-grip]').first().boundingBox({timeout:2200})
   const to=await p.evaluate(([x,y])=>{const o=new DOMPoint(x,y).matrixTransform(view.getScreenCTM());return [o.x,o.y]},test.at)
   await p.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await p.mouse.down()
   await p.mouse.move(...to,{steps:6});await p.mouse.up()
   result.drag=await p.evaluate(()=>({values:task?.values,pass:!!(locked||task?.won||mode==='film')}))
   if(!result.drag.pass)throw Error('drag for first gate '+test.key+' ended at '+JSON.stringify(result.drag.values)+' instead of a passing design. Use SVG pixels or define Model.drag.')
  }
 }finally{await b.close()}
}
run().catch(e=>result.errors.push(String(e.message).slice(0,320))).finally(()=>{
 if(dest)fs.writeFileSync(dest,JSON.stringify(result,null,2))
 console.log('Screen checks',result.languages.map(x=>x.lang+': '+x.states+' states, '+x.goals+' objectives'))
 if(result.errors.length){console.error(result.errors);process.exitCode=1}
})
