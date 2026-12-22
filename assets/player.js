'use strict';
(()=>{
const {lesson:d,timing,theme}=CourseData,M=StudioModel,D=StudioDiagram,T=StudioClock
const $=id=>document.getElementById(id), audio=$('audio'),stage=$('stage'),ctx=stage.getContext('2d')
const tracks=Object.keys(timing), q=new URLSearchParams(location.search)
let lang=tracks.includes(q.get('lang'))?q.get('lang'):tracks[0],cc=d.languages.includes(q.get('cc'))?q.get('cc'):q.get('cc')==='off'?null:lang
let cues=timing[lang], stop=-1, key=null, form={}, mode='', step=0, hints=0, marks=[], drag, cursor=0, timer, passed=false, last=-1
const tracksReady=new Map()
let changing=0
async function openTrack(t,rolling){
 const nonce=++changing, l=lang
 audio.pause()
 const path=l+'.mp3'
 let url=path
 // Static hosts without byte ranges can seek accurately on a local object URL.
 if(location.protocol==='http:'||location.protocol==='https:'){
   if(!tracksReady.has(l)){
     try{
       const response=await fetch(path)
       if(!response.ok)throw Error(response.status)
       const blob=await response.blob()
       tracksReady.set(l,URL.createObjectURL(blob))
     }catch{ /* Let the media element handle native streaming. */ }
   }
   url=tracksReady.get(l)||path
 }
 if(nonce!==changing)return
 audio.onloadedmetadata=()=>{
   if(nonce!==changing)return
   audio.currentTime=t;cursor=t;paint()
   if(rolling)play()
 }
 audio.src=url;audio.load()
}
const saved='silicon-studio:'+d.id+':labs',complete=new Set()
try{for(const n of JSON.parse(localStorage.getItem(saved)||'[]'))complete.add(n)}catch{}
const labs=d.labs||[], practice=d.beats.filter(b=>b.stop).map(b=>b.stop)
const tr=(cn,en)=>lang==='zh'?cn:en, L=x=>x[lang], fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const duration=()=>cues.at(-1).end
for(const [k,v] of Object.entries(theme))document.documentElement.style.setProperty('--'+k,v)
function lists(id,options,value){
 const e=$(id);e.replaceChildren()
 for(const [k,v] of options)e.add(new Option(v,k))
 e.value=value
}
function btn(parent,name,click,primary=false){
 const e=document.createElement('button');e.textContent=name;e.onclick=click
 if(primary)e.className='prime'
 parent.append(e);return e
}
const languageName=l=>({zh:'中文',en:'English'}[l]||l)
function labels(){
 document.documentElement.lang=lang;document.title=L(d.title)
 $('name').textContent=d.label+'  ·  '+L(d.title)
 $('language').textContent=tr('配音','Audio')
 $('listenLabel').textContent=tr('连续播放','Listen only')
 $('sourceLabel').textContent=tr('来源与改编','Sources & credits')
 $('scrub').max=duration();$('scrub').ariaLabel=tr('时间轴','Seek')
 $('jump').ariaLabel=tr('跳转至场景','Jump to scene')
 lists('voice',tracks.map(l=>[l,languageName(l)]),lang)
 lists('cc',[...d.languages.map(l=>[l,languageName(l)]),['off',tr('关','Off')]],cc||'off')
 lists('jump',d.beats.map((b,i)=>[i,fmt(cues[i].start)+'  '+L(b.heading)+(b.stop?' ◆':'')+' · '+L(b.line).slice(0,32)]),0)
 $('sources').replaceChildren()
 for(const s of d.sources||[]){
   const row=document.createElement('p'),link=document.createElement('a')
   if(/^https?:\/\//.test(s.url)){link.href=s.url;link.target='_blank';link.rel='noreferrer'}
   link.textContent=s.title;row.append(link,' '+[s.author,s.license,s.changes].filter(Boolean).join(' · '));$('sources').append(row)
 }
}
function paint(){
 const t=Math.min(duration(),audio.currentTime||0),a=T.at(cues,t),i=key?stop:a.index,b=d.beats[i]
 const feedback=key&&passed?L(d.tasks[key].success):''
 marks=StudioFrame.draw(ctx,{lesson:d,beat:b,model:M,theme,index:i,p:key?1:a.p,lang,cc,task:key,state:form,feedback},D)||[]
 $('scrub').value=t;$('time').textContent=fmt(t)+' / '+fmt(duration())
 $('jump').value=i
 $('play').textContent=key?(mode==='stop'?tr('看演示','Watch'):tr('片尾','Menu')):mode==='end'?tr('重看','Replay'):audio.paused?tr('▶ 播放','▶ Play'):tr('Ⅱ 暂停','Ⅱ Pause')
 const caption=key?(feedback||L(d.tasks[key].prompt)):(cc?b.line[cc]:'')
 if($('caption').textContent!==caption){$('caption').textContent=caption;stage.ariaLabel=caption||L(b.heading)}
}
function closePanel(){
 clearTimeout(timer);key=null;stop=-1;mode='';drag=null;passed=false
 $('work').className='work';$('panel').hidden=true
}
function play(){
 audio.playbackRate=parseFloat($('rate').value)
 audio.play().catch(e=>{if(e.name!=='AbortError')$('caption').textContent=tr('请点播放重试，检查本地音频文件。','Press play and check the local audio file.')})
}
function seek(t,start){
 closePanel();cursor=Math.max(0,Math.min(duration(),t));audio.currentTime=cursor
 if(start)play();else audio.pause()
 paint()
}
function watch(){
 if(mode==='lab'||mode==='practice')return end()
 const t=cues[stop].end+.001
 if(t>=duration())return end()
 seek(t,true)
}
function toggle(){
 if(key)return watch()
 if(mode==='end'||audio.ended)return seek(0,true)
 if(audio.paused)play();else audio.pause()
 paint()
}
function panel(title,tag,prompt){
 $('work').className=key?'work busy grab':'work busy'
 $('panel').hidden=false;$('panel').scrollTop=0
 $('mode').textContent=tag;$('taskTitle').textContent=title;$('prompt').textContent=prompt
 for(const s of ['inputs','actions','levels','message'])$(s).replaceChildren()
}
function end(){
 audio.pause();closePanel();mode='end'
 panel(tr('下一步','What next?'),tr('本课完成','LESSON COMPLETE'),L(d.title))
 btn($('actions'),tr('重看','Replay'),()=>seek(0,true))
 if(practice.length)btn($('actions'),tr('练习','Practice'),()=>enter('practice',0))
 if(labs.length)btn($('actions'),tr('挑战实验室','Challenge lab'),()=>enter('lab',0),true)
 paint()
}
function enter(kind,idx,keep=false){
 clearTimeout(timer);audio.pause();mode=kind;step=idx;passed=false;drag=null
 const list=kind==='lab'?labs:practice
 stop=kind==='stop'?idx:kind==='lab'?cues.length-1:d.beats.findIndex(b=>b.stop===list[idx])
 key=kind==='stop'?d.beats[idx].stop:list[idx]
 if(!keep){hints=0;form=M.initial(key)}
 const task=d.tasks[key]
 panel(L(task.title),kind==='stop'?tr('轮到你了','YOUR TURN'):(kind==='lab'?'LAB ':tr('练习 ','PRACTICE '))+(idx+1)+' / '+list.length,L(task.prompt))
 if(kind!=='stop')list.forEach((id,n)=>{
   const cur=btn($('levels'),String(n+1)+(complete.has(id)?' ✓':''),()=>enter(kind,n))
   if(n===idx)cur.classList.add('current')
 })
 for(const spec of M.controls(key)){
   const wrap=document.createElement('div');wrap.className='knob'
   const label=L(spec.label);wrap.append(label)
   const change=by=>{adjust(spec.id,form[spec.id]+by);if(mode==='stop'&&M.grade(d.inputs,key,form).ok)submit()}
   btn(wrap,'−',()=>change(-1)).ariaLabel=label+' −'
   const v=document.createElement('output');v.id='v-'+spec.id;v.textContent=form[spec.id];wrap.append(v)
   btn(wrap,'+',()=>change(1)).ariaLabel=label+' +'
   $('inputs').append(wrap)
 }
 btn($('actions'),tr('检查','Check'),submit,true)
 btn($('actions'),tr('提示','Hint'),()=>{
   const arr=L(task.hints);$('message').textContent=arr[Math.min(hints++,arr.length-1)]
 })
 btn($('actions'),tr('重置','Reset'),()=>enter(kind,idx))
 btn($('actions'),kind==='stop'?tr('看演示','Watch'):tr('返回','Finish'),watch)
 paint()
}
function adjust(id,v){
 if(passed||!key)return
 const spec=M.controls(key).find(s=>s.id===id)
 form[id]=Math.max(spec.min,Math.min(spec.max,Math.round(v)))
 $('v-'+id).textContent=form[id]
 const r=M.grade(d.inputs,key,form)
 $('message').textContent=r.ok?tr('符合目标，可以检查。','Ready to check.'):L(r.note)
 paint()
}
function submit(){
 if(!key||passed)return
 const r=M.grade(d.inputs,key,form)
 if(!r.ok){$('message').textContent=L(r.note);return}
 passed=true;paint()
 $('message').textContent=L(d.tasks[key].success)
 for(const el of $('inputs').querySelectorAll('button'))el.disabled=true
 if(mode==='stop'){
   $('actions').replaceChildren()
   btn($('actions'),tr('继续','Continue'),watch,true)
   timer=setTimeout(watch,1850);return
 }
 complete.add(key);try{localStorage.setItem(saved,JSON.stringify([...complete]))}catch{}
 $('levels').children[step].textContent=(step+1)+' ✓'
 $('actions').replaceChildren()
 const more=step+1<(mode==='lab'?labs:practice).length
 btn($('actions'),more?tr('下一关','Next'):tr('完成','Finish'),()=>more?enter(mode,step+1):end(),true)
 btn($('actions'),tr('再试','Retry'),()=>enter(mode,step))
}
const point=e=>{
 const r=stage.getBoundingClientRect()
 return {x:(e.clientX-r.left)*stage.width/r.width,y:(e.clientY-r.top)*stage.height/r.height}
}
stage.onpointerdown=e=>{
 if(!key||passed)return
 const pt=point(e),dist=m=>Math.hypot(m.x-pt.x,m.y-pt.y)
 const hit=marks.slice().sort((a,b)=>dist(a)-dist(b))[0]
 if(!hit||dist(hit)>Math.max(43,22*stage.width/stage.clientWidth))return
 drag={...hit,idPtr:e.pointerId,p0:pt[hit.axis],s0:form[hit.id]}
 stage.setPointerCapture(e.pointerId);e.preventDefault()
}
stage.onpointermove=e=>{
 if(drag&&drag.idPtr===e.pointerId)adjust(drag.id,drag.s0+(point(e)[drag.axis]-drag.p0)/drag.unit)
}
stage.onpointerup=e=>{
 if(!drag||drag.idPtr!==e.pointerId)return
 drag=null;if(mode==='stop')submit()
}
stage.onpointercancel=()=>drag=null
function tick(){
 if(mode||audio.paused)return
 const t=audio.currentTime,hit=$('listen').checked?-1:T.crossing(d,cues,cursor,t)
 if(hit>=0){enter('stop',hit);return}
 cursor=t;paint()
}
function loop(stamp){
 if(stamp-last>30){tick();last=stamp}
 requestAnimationFrame(loop)
}
$('voice').onchange=()=>{
 const from=cues;lang=$('voice').value;cues=timing[lang]
 const t=T.map(from,cues,audio.currentTime),rolling=!audio.paused
 audio.pause();cursor=t;labels();openTrack(t,rolling)
 if(key)enter(mode,step,true);else if(mode==='end')end()
 paint()
}
$('cc').onchange=()=>{cc=$('cc').value==='off'?null:$('cc').value;paint()}
$('listen').onchange=()=>{if(mode==='stop'&&$('listen').checked)watch()}
$('play').onclick=toggle;$('back').onclick=()=>seek(audio.currentTime-10,!audio.paused)
$('rate').onchange=()=>audio.playbackRate=parseFloat($('rate').value)
$('jump').onchange=()=>seek(cues[Number($('jump').value)].start,!audio.paused)
$('scrub').oninput=()=>seek(Number($('scrub').value),!audio.paused)
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('work').requestFullscreen()
document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}})
audio.onended=()=>{if(!key)end()};audio.onpause=paint;audio.onseeked=paint;audio.ontimeupdate=tick
labels();paint();requestAnimationFrame(loop)
const initialTime=q.get('end')==='1'||labs.includes(q.get('lab'))?duration():practice.includes(q.get('try'))?cues[d.beats.findIndex(b=>b.stop===q.get('try'))].end:Math.min(duration(),Math.max(0,Number(q.get('t'))||0))
openTrack(initialTime,false)
if(q.get('end')==='1')end()
else if(labs.includes(q.get('lab')))enter('lab',labs.indexOf(q.get('lab')))
else if(practice.includes(q.get('try')))enter('stop',d.beats.findIndex(b=>b.stop===q.get('try')))

})()
