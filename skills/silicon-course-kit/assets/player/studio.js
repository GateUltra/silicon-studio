'use strict';
const $=s=>document.querySelector(s),by=id=>document.getElementById(id),main=by('mainAudio'),coach=by('coach'),view=by('view'),player=by('player'),book=course.book,tracks=course.tracks,gates=course.gates,key='signature.'+course.version+'.'+course.id+'.',params=new URLSearchParams(location.search)
function save(n,v){try{localStorage.setItem(key+n,v)}catch{}}
function read(n){try{return localStorage.getItem(key+n)}catch{return null}}
let zh=(params.get('lang')||read('lang'))==='zh',enTrack=tracks[read('voice')]&&read('voice')!=='zh'?read('voice'):'cast',v=zh?'zh':enTrack,cc=zh?1:0,rate=1,tab=0,mode='film',task=null,drag=null,returnTo=null,progress=0,muted=false,stamp=-1,painted='',pose=-1,actor=-1,callback=null,comment=null,done=new Set(),attempted=new Set(),practiceDone=new Set(),wasPlaying=false,locked=false,toast='',timer,version=0,token=0,commands=[],ended=false
const T=(a,b)=>zh?b:a,txt=a=>a[+zh],fmt=t=>Math.floor(t/rate/60)+':'+String(Math.floor(t/rate%60)).padStart(2,'0'),pad=n=>String(n).padStart(2,'0'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),bound=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),ease=x=>{let u=bound(x);return u*u*(3-2*u)},lerp=(a,b,p)=>a+(b-a)*p
const N=book.length,nearestLab=n=>gates.reduce((j,g,i)=>Math.abs(g.at-n)<Math.abs(gates[j].at-n)?i:j,0)
const times=()=>tracks[v].time,length=()=>times()[N],segment=t=>bound(times().findLastIndex(q=>q<=t),0,N-1)
const phase=t=>{let i=segment(t);return i+bound((t-times()[i])/(times()[i+1]-times()[i]),0,.99999)}
const tickAt=q=>{let i=Math.floor(q);return i>=N?length():lerp(times()[i],times()[i+1],q-i)}
const stopAt=i=>{const j=gates[i].at;return times()[j+1]-Math.min(course.stopLead,(times()[j+1]-times()[j])*.25)}
const button=(act,word,cls='',attr='')=>`<button class="${cls}" data-action="${act}" ${attr}>${word}</button>`,ctrl=(a,w,c='')=>`<button class="${c}" data-lab="${a}">${w}</button>`
let fixedSubs=false,started=false,comparison=null
const pocket=matchMedia('(max-width:650px)')

const smallBoard=()=>window.Handset?.immersive?!!task&&!player.classList.contains('folded'):pocket.matches
function sizeStage(){
 view.setAttribute('viewBox','0 0 896 366')
 painted='';paint(true)
}
const voices={cast:['Original cast','角色原声'],gb:['British English','英式英语'],us:['American English','美式英语'],ind:['Indian English','印度英语'],zh:['Mandarin','普通话']},short={cast:['Cast','角色'],gb:['UK','英式'],us:['US','美式'],ind:['IN','印度'],zh:['中文','中文']},langs=['English','简体中文','Deutsch','Español','Français','日本語','한국어']
function label(id,html,title){let el=by(id);if(el.innerHTML!==html)el.innerHTML=html;el.title=title;el.setAttribute('aria-label',title)}
function head(){
 const nav=by('courseNav')
 if(nav){
  nav.innerHTML=[['index',T('Overview','课程主页')],['notes',T('Guide','讲义')],['slides',T('Slides','幻灯片')],['quiz',T('Quiz','测验')]].map(([k,t])=>'<a href="../'+k+'.html?lang='+T('en','zh')+'">'+t+'</a>').join('')
  nav.hidden=!course.module
 }
 window.Handset?.localize()
 document.documentElement.lang=zh?'zh-CN':'en'
 by('course').textContent=txt(Lab.tag);$('h1').textContent=txt(Lab.title)
 by('en').classList.toggle('on',!zh);by('zh').classList.toggle('on',zh)
 by('opt').textContent=T('Pause for activities','遇到操作题时暂停')
 by('progress').max=length();by('progress').setAttribute('aria-label',T('Lesson time','课程进度'))
 by('total').textContent=fmt(length())
 by('stops').innerHTML=gates.map((x,i)=>`<i style="left:${stopAt(i)/length()*100}%" class="${done.has(i)?'done':''}"></i>`).join('')
 label('back',I('back',21),T('Back 10 seconds','后退 10 秒'));label('close',I('close'),T('Close','关闭'))
 label('mute',I(muted?'mute':'sound'),muted?T('Unmute','取消静音'):T('Mute','静音'))
 label('rate',rate+'×',T('Speed','播放速度'))
 label('voice',I('wave',16)+txt(short[v])+I('down',13),T('Narration','选择配音'))
 label('captions','<span style="opacity:'+(cc===-1?.55:1)+'">CC</span>',T('Subtitles','字幕'))
 label('wide',I(expanded()?'close':'wide'),T('Toggle fullscreen','切换全屏'))
 $('footer').innerHTML=(course.credits?'<a href="CREDITS.txt" target="_blank" rel="noopener">'+T('Credits','来源与许可')+' ↗</a>':'')+(course.source?'<a target="_blank" rel="noopener noreferrer" href="'+esc(course.source)+'">'+T('Original lab','老师的实验')+' ↗</a>':'')+'<span>'+(tracks[v].silent?T('Teaching model · Silent preview','教学模型 · 静音预览'):T('Teaching model · Illustrations and synthetic voices','教学模型 · 插画与合成配音'))+(course.draft?T(' · Draft',' · 草稿'):'')+'</span>'
}
function sidebar(){
 const extra=['practice','challenge'].includes(mode)
 by('tabs').hidden=extra
 by('tabs').innerHTML=['chapters','trans','note'].map((n,i)=>button('tab'+i,I(n,17)+[T('Chapters','章节'),T('Transcript','讲稿'),T('Notes','笔记')][i],tab===i?'on':'')).join('')
 const el=by('sidebar')
 by('links').innerHTML=extra?button('return',I('return')+T('Back to lesson','返回课堂'))+button(mode==='practice'?'challenge':'practice',I('arr')+(mode==='practice'?txt(Lab.hard):T('Practice','练习'))):button('practice',I('pencil',16)+T('Practice','练习')+I('arr',15))+button('challenge',I('layers',17)+txt(Lab.hard)+I('arr',15))
 if(!extra)by('links').innerHTML=button('practice',I('pencil',15)+T('Practice','练习'))+button('challenge','<i class="cubeIcon">'+I('layers',24)+'</i><span><small>'+T('03 LABS','三关挑战')+'</small>'+txt(Lab.hard)+'</span>'+I('arr',18),'ticket')
 if(mode==='practice'){
 el.innerHTML=`<div class="pad"><small>${T('Practice','动手练习')} · ${practiceDone.size} / ${Lab.practice.length}</small><h3>${T('At the workbench','独立操作练习')}</h3>${Lab.practice.map((n,i)=>button('practice'+i,(practiceDone.has(i)?I('check'):pad(i+1))+txt(n),'stage-btn '+(task.i===i?'active-row':''))).join('')}<p>${Lab.hint(task)}</p>${button('reset',I('undo')+T('Try again','重做'),'outline')}</div>`
 }else if(mode==='challenge'){
 el.innerHTML=District.side(task)
 if(!task.lobby&&!task.briefing){
  by('cmd').oninput=suggest;by('cmd').onkeydown=e=>{
   if(e.key==='Tab'&&e.currentTarget.value&&$('.cmd button')){e.preventDefault();by('cmd').value=$('.cmd button').textContent;suggest()}
   if(e.key==='Enter'){e.preventDefault();runCmd(by('cmd').value)}}
  suggest();checks()
 }
 }else if(tab===0){
 el.innerHTML='<div id="chapters">'+Lab.chapters.map((a,i)=>button('go'+i,`<svg class="thumbnail" viewBox="0 0 60 42">${Lab.thumb(i)}</svg><span><small>${T('Chapter ','第 ')+pad(i+1)+T('',' 章')}</small>${txt(a)}</span><time>${fmt(times()[course.chapters[i].at])}</time>`,'chapter')).join('')+'</div><div id="jobs"><h3 class="row">'+I('lab')+T('Hands-on labs','课堂操作')+`<span class="count">${done.size} / ${gates.length}</span></h3>`+Lab.jobs.map((a,i)=>button('job'+i,`<i class="${done.has(i)?'done':''}">${I(done.has(i)?'check':'hand',16)}</i>${txt(a)}<time>${fmt(stopAt(i))}</time>`,'job')).join('')+'</div>'
 }else if(tab===1){
 el.innerHTML='<div id="transcript">'+book.map(a=>a.lines).map((l,i)=>button('sentence'+i,`<time>${fmt(times()[i])}</time>${esc(l[cc<0?+zh:cc])}`)).join('')+'</div>'
 }else{
 el.innerHTML=`<div class="pad"><textarea aria-label="Notes" placeholder="${T('Your observations…','记录观察到的现象…')}"></textarea>${button('mark',I('pencil')+T('Insert timestamp','插入时间点'),'outline')}<p>${T('Saved on this browser.','自动保存在本机浏览器中。')}</p></div>`
 $('textarea').value=read('notes')||'';$('textarea').oninput=e=>save('notes',e.target.value)
 }
 highlight()
}
function highlight(){
 let i=segment(progress)
 document.querySelectorAll('.chapter').forEach((b,j)=>b.classList.toggle('on',course.chapters.findLastIndex(c=>i>=c.at)===j))
 document.querySelectorAll('.job').forEach((b,j)=>b.classList.toggle('on',mode==='lab'&&task.i===j))
 document.querySelectorAll('#transcript button').forEach((b,j)=>{b.classList.toggle('on',i===j);if(i===j)by('transcript').scrollTop=b.offsetTop-by('transcript').offsetTop-100})
}
function checks(){if(!by('checks'))return
 if(mode==='challenge')District.checks(task);else by('checks').innerHTML=Lab.checks(task).map(([label,val])=>`<div class="checkline">${label}<b>${val}</b></div>`).join('')
 by('response').textContent=commands.slice(-4).join('\n');by('response').scrollTop=999
}
function suggest(){
 let a=by('cmd').value.trim();$('.cmd').innerHTML=District.commandList(task).filter(c=>c.startsWith(a)).slice(0,6).map(c=>button('cmd:'+c,c)).join('')
}
function runCmd(c){c=c.trim();commands.push('› '+c);by('cmd').value='';suggest()
 if(District.commandList(task).includes(c)){act('cmd:'+c);commands.push(District.metrics(task).map(r=>r[1]).join(' · '))}
 else commands.push(T('Unknown command. Select a suggestion.','无法识别，请选取补全提示。'))
 checks()
}
function photo(a,p){
 const m=course.mentors[a],art=m.portraits
 if(art?.length){
  const mirror=art.length>1||m.mirror?.[p]===false?'none':'scaleX(-1)'
  if(art.length>1)return 'background:center bottom / contain no-repeat url(pack-assets/'+art[p]+');transform:'+mirror
  return 'background-image:url(pack-assets/'+art[0]+');background-position:'+p*100/3+'% '+m.row*100+'%;transform:'+mirror
 }
 return course.art?'background-position:'+p*100/3+'% '+a*100+'%;transform:'+(course.mentors[a].mirror?.[p]===false?'none':'scaleX(-1)'):'background: center / 56% no-repeat url(mark.svg)'}
function mentor(s,p,words){
 if(s!==actor||p!==pose||by('who').dataset.track!==v){
 by('who').dataset.track=v
 actor=s;pose=p
 $('#portrait span').style.cssText=photo(s,p)
 const profileTitle=T('About '+Lab.names[s][0],'查看'+Lab.names[s][1]+'的人物介绍')
 by('portrait').title=profileTitle;by('portrait').setAttribute('aria-label',profileTitle)
 by('who').innerHTML=I('wave',17)+txt(Lab.names[s])+`<small>${tracks[v].silent?'CC':({cast:'CAST',us:'US',gb:'UK',zh:'中文',ind:'IN'})[v]} · ${txt(Lab.roles[s])}</small>`
 }
 if(by('cc').textContent!==words)by('cc').textContent=words
}
let spoken=''
function taskID(){return task.lobby&&course.intro?course.intro:task.briefing&&course.briefing?course.briefing:task.won?task.spec.ok:task.spec.prompt}
function entry(victory=false,instant=false){
 const el=by('landing')
 el.innerHTML=District.lobby(victory);el.hidden=false;task.victory=victory
 Impact.start(victory||instant)
}
function showBriefing(instant=false){
 const el=by('landing')
 el.innerHTML=Impact.briefing();el.hidden=false;Impact.start(instant)
}
function cinema(now){
 if(task?.briefing||task?.lobby||ended)Impact.update(now)
}
function paint(force=false){
 const cover=by('cover'),desk=!!course.expertDesk&&task?.advanced&&task.i===2&&!task.briefing
 document.body.classList.toggle('reviewDesk',!!desk)
 cover.hidden=!!(started||task||ended||progress>0||!course.cover||!course.backdrop)
 if(!cover.hidden&&force)cover.innerHTML='<div><small>'+esc(course.code)+'</small><strong>'+esc(txt(course.cover))+'</strong>'+button('startFilm',I('play',18)+T('Start lesson','开始学习'),'amber')+'</div>'
 let q=phase(progress),idx=Math.floor(q),n=idx,p=q-idx,hard=mode==='challenge'
 if(force||idx!==stamp){
  by('fig').textContent=mode==='film'?'FIG. '+pad(course.chapters.findLastIndex(c=>n>=c.at)+1):hard?(task.lobby?'LAB':pad(task.i+1)+' / 03'):mode==='practice'?T('DRILL','练习')+' '+pad(task.i+1):T('TRY','操作')
  $('h2').textContent=mode==='film'?txt(book[n].title):hard?District.title(task):txt(mode==='practice'?Lab.practice[task.i]:Lab.jobs[task.i])
  const title=mode==='film'?T('Try it','我来试试'):mode==='lab'?T('Continue','继续讲解'):T('Lesson','回课堂')
  label('try',I(mode==='film'?'hand':'return',16)+title,title)
  if(by('listen').classList.contains('blocked'))label('listen',I('sound',16)+T('Play voice','播放讲解'),T('Play mentor audio','播放导师讲解'))
  else label('listen','<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3 4v6h6M3 10a9 9 0 1 1 1 7"/><path fill="currentColor" d="m11 9 5 3-5 3z"/></svg>'+T('Hear again','重听导师'),T('Replay mentor','重听导师'))
  highlight();stamp=idx
 }
 let id=task?taskID():'',poseNow=task?.won?3:task?1:book[n].pose
 if(comment){id=comment.id;poseNow=comment.pose}
 const speaker=id?course.replies[id].s:book[n].s
 let line=cc<0?'':id?course.replies[id].lines[cc]:book[n].lines[cc]
 mentor(speaker,poseNow,line)
 by('cc').hidden=cc<0
 document.querySelector('.mentor').classList.toggle('captionless',cc<0)
 const notice=by('instruction')
 notice.hidden=true
 if(task&&!task.lobby&&!task.briefing){
  const guide=hard?District.instruction(task):Lab.prompt(task)
  let detail='',r=measure(task.spec,task.values),title=guide
  if(task.transition&&task.nominal)title=T('First check passed · ','第一阶段通过 · ')+guide
  if(task.compareNeeded)detail=txt(course.replies[task.spec.compare].lines)
  else if(task.error)detail=T('Check ','请检查 ')+Outcome.reading(task.spec,task.values,false)
  else if(comment?.pose===3||task.won){
   title=T('Accepted','已通过')+(mode==='lab'?T(' · Mentor review',' · 导师点评中'):'')
   detail=Outcome.reading(task.spec,task.values)
   if(mode==='lab'){
    const ref=Outcome.exemplar(task.spec)
    if(ref&&!Outcome.same(ref,task.values))detail+='  ·  '+T('Another solution follows','接下来比较另一种解法')
   }
  }
  notice.textContent=title+(detail?'   —   '+detail:'')
  notice.hidden=!!(hard&&task.i===2&&!task.hint&&!detail&&!task.transition&&!task.won)
 }else if(!task&&comparison&&idx===comparison.index&&!ended){
  notice.hidden=false
  notice.textContent=T('Your solution','你的方案')+'  '+Outcome.reading(comparison.spec,comparison.values)+'   ·   '+T('Showing another solution','正在演示另一种解法')
 }
 let unique=task?version:Math.round(progress*30)
 if(force||unique!==painted){
  painted=unique
  by('movie').hidden=by('scanline').hidden=by('meter').hidden=true
  view.style.clipPath=''
  const frame=book[n], film=!task && frame.shot && Instruments.shot(frame.shot,p,q)
  view.style.visibility=film?'hidden':''
  if(!film)view.innerHTML=task?.lobby||task?.briefing?'':Lab.art(task,frame,p,q)
  by('liveChecks').hidden=!hard||task.lobby||!!task.briefing
  if(hard)District.checks(task)
 }
 if(force){
  Tutor.display(task)
  by('tools').hidden=!task||!!task.lobby||!!task.briefing
  by('tools').innerHTML=task?(hard?District.tools(task):Lab.tools(task)):''
  checks()
  if(hard&&task&&!task.lobby&&!task.briefing)for(const ext of (window.StudioDocks||[]))ext(task,by('tools'))
  window.Handset?.sync()
 }
 let t=fmt(progress);if(by('clock').textContent!==t)by('clock').textContent=t
 by('progress').value=progress;by('progress').style.setProperty('--v',100*progress/length()+'%')
 let playing=!main.paused||!!callback
 if(by('play').dataset.active!==String(playing)||force){by('play').dataset.active=playing;label('play',I(playing?'pause':'play',18),playing?T('Pause','暂停'):T('Play','播放'))}
}
// A profile freezes both the narration and the timed feedback of an exercise.
let pendingReview=null
function clearReview(){
 clearTimeout(pendingReview?.timer)
 pendingReview=null
}
function scheduleReview(finish,delay){
 clearReview()
 pendingReview={finish,delay}
 if(!by('personDialog').open)resumeReview()
}
function resumeReview(){
 if(!pendingReview)return
 const review=pendingReview
 review.until=performance.now()+review.delay
 review.timer=setTimeout(review.finish,review.delay)
}
function openMentorProfile(){
 const d=by('personDialog'),name=Lab.names[actor],profile=mentorProfiles[name?.[0]]
 if(d.open||!profile)return
 const sourceLinks=profile.sources.map(source=>`
  <a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer" hreflang="en">
   <span>${esc(txt(source.title))}<small>${esc(txt(source.publisher))}</small></span>${I('arr',18)}
  </a>`).join('')
 const bio=by('bio')
 bio.innerHTML=`
  <div class="profile-heading">
   <div class="bust" aria-hidden="true"><span style="${photo(actor,0)}"></span></div>
   <div>
    <div class="profile-years">${profile.years}</div>
    <h2 id="personName">${esc(txt(name))}</h2>
    ${zh?' <div class="profile-latin" lang="en">'+esc(name[0])+'</div>':''}
    <div class="profile-field">${esc(txt(profile.field))}</div>
   </div>
  </div>
  <div class="profile-copy">
   <p id="personBrief">${esc(txt(profile.brief))}</p>
   <details>
    <summary>
     <span class="more">${T('Read full profile','展开人物介绍')}</span>
     <span class="less">${T('Show less','收起人物介绍')}</span>${I('down')}
    </summary>
    <section><h3>${(profile.fictional?T('Workshop role','工坊角色'):T('Life and work','生平与贡献'))}</h3><p>${esc(txt(profile.history))}</p></section>
    <section class="profile-lesson">
     <h3>${I('lab',16)} ${T('In this lesson','回到本课')} · ${esc(txt(Lab.roles[actor]))}</h3>
     <p>${esc(txt(profile.lesson))}</p>
    </section>
    <section>
     <h3>${(profile.fictional?T('Lesson sources','课程资料'):T('Historical sources','历史资料'))} <small>${T('Open in a new tab','英文原文 · 在新标签页打开')}</small></h3>
     <div class="profile-sources">${sourceLinks}</div>
    </section>
   </details>
   <div class="profile-credit">${I('wave',15)} ${tracks[v].silent?T('Silent preview','静音预览'):T('Synthetic voice','合成配音')} · ${esc(tracks[v].cast[actor])}</div>
  </div>`
 showReading('portrait')
}
function showReading(backId){
 const d=by('personDialog'),bio=by('bio')
 const filmPlaying=!main.paused,coachPlaying=!coach.paused&&!coach.ended,tag=token
 main.pause()
 coach.pause()
 if(pendingReview){
  clearTimeout(pendingReview.timer)
  pendingReview.delay=Math.max(0,pendingReview.until-performance.now())
 }
 d.onclose=()=>{
  d.onclose=null
  ;(backId==='portrait'?by('portrait'):document.querySelector('[data-action=reference]'))?.focus({preventScroll:true})
  if(tag!==token)return
  resumeReview()
  if(coachPlaying&&!coach.ended&&!coach.error)coach.play().catch(e=>{
   if(tag===token&&e.name!=='AbortError')coach.onerror?.(e)
  })
  if(filmPlaying)start()
 }
 d.showModal()
 bio.scrollTop=0
}
function stopVoice(){
 token++;clearTimeout(timer);clearReview();coach.onended=null;coach.onerror=null;coach.pause();callback=null;comment=null;locked=false
}
function say(id,ok=false,intro=false){
 if(!id||!course.replies[id])return
 stopVoice();spoken=id;by('listen').classList.remove('blocked')
 const tag=token,auto=mode==='lab'&&ok;locked=!!ok
 comment={id,pose:ok||task.won||task.victory?3:intro?0:2}
 if(ok){
  if(mode==='lab')done.add(task.i)
  if(mode==='practice')practiceDone.add(task.i)
  if(mode==='challenge')District.award(task)
  head();sidebar()
 }
 const finish=()=>{
  if(tag!==token)return
  if(by('personDialog').open){scheduleReview(finish,0);return}
  clearReview();coach.onended=coach.onerror=null;callback=null;locked=false
  if(auto){
   const g=task.spec,f=Outcome.exemplar(g)
   comparison=f&&!Outcome.same(f,task.values)?{index:g.at+1,spec:g,values:{...task.values}}:null
   back(true);return
  }
  if(ok){task.won=true;paint(true);return}
  comment=null;paint(true)
 }
 callback=auto?finish:null;paint(true)
 if(muted){scheduleReview(finish,ok?1800:3000);return}
 const msg=tracks[v].msg[id]
 if(!msg){scheduleReview(finish,ok?1800:3000);return}
 coach.muted=muted
 coach.src='audio/'+msg+'.mp3';coach.playbackRate=rate;coach.onended=finish
 const fallback=e=>{
  if(tag!==token||e?.name==='AbortError')return
  by('listen').classList.add('blocked')
  by('listen').innerHTML=I('sound',16)+T('Play voice','播放讲解')
  scheduleReview(finish,3000)
 }
 coach.onerror=fallback
 // The feedback recording owns the resume point. Media errors take the timed fallback.
 coach.play().catch(fallback)
}
function enter(which,i,auto=false,reset=false){
 comparison=null;window.Handset?.resetBoard()
 if(!task){wasPlaying=!main.paused;returnTo={time:progress,ended,playing:wasPlaying}}
 if(which==='challenge'&&mode!=='challenge')District.beginRound()
 const enteringExpert=which==='challenge'&&i===2&&!reset
 stopVoice();main.pause();ended=false;by('end').hidden=true;commands=[];drag=null;spoken=''
 mode=which;task=which==='challenge'?District.create(i,reset):Lab.create(which,i);task.mode=mode;task.i=i
 if(enteringExpert)task.briefing=true
 if(which==='lab'&&auto){attempted.add(i);progress=stopAt(i);returnTo={time:progress,playing:true,ended:false}}
 player.className='player '+(player.classList.contains('max')?'max ':'')+mode+' active'+(task.lobby?' lobby':task.briefing?' mission':task.advanced&&task.i===2?' expert':'')
 by('landing').hidden=true;by('landing').innerHTML='';by('end').innerHTML=''
 if(task.lobby)entry();else if(task.briefing)showBriefing()
 version++;sidebar();sizeStage()
 say(taskID(),false,true)
 if(innerWidth<981&&player.getBoundingClientRect().top<0)player.scrollIntoView({block:'start'})
}
function leave(){
 window.Handset?.resetBoard()
 stopVoice();spoken='';drag=null;mode='film';task=null;player.classList.remove('lab','active','challenge','practice','lobby','mission','expert');by('end').hidden=true;by('landing').hidden=true;by('landing').innerHTML='';by('end').innerHTML='';ended=false
 view.setAttribute('viewBox',smallBoard()?'0 0 704 366':'0 0 896 366')
}
function back(auto=false){
 const r=returnTo||{time:progress};if(!auto)comparison=null;leave();returnTo=null
 progress=r.time;main.currentTime=progress;head();sidebar();paint(true)
 if(r.ended){end();return}
 if(auto||r.playing)start()
}
function act(a,pt){
 if(!task||locked||task.briefing||task.lobby)return
 if(a==='next'){if(task.i+1<Lab.practice.length)enter('practice',task.i+1);else enter('challenge',-1);return}
 if(a==='reset'){enter(mode,task.i,false,true);return}
 if(task.won&&a!=='report')return
 const hard=mode==='challenge'
 stopVoice();spoken=''
 let out=Lab.act(task,a,pt);version++
 if(out)say(out[0],out[1],out[2]);else paint(true)
}

function start(){
 if(task){back(true);return}
 started=true;by('cover').hidden=true
 if(ended){jump(0,true);return}
 main.playbackRate=rate;main.muted=muted
 main.play().then(()=>paint()).catch(e=>{if(e.name!=='AbortError'){by('cc').textContent=T('Select play to resume audio.','请点击播放以恢复声音。')}})
}
function toggle(){
 if(callback){stopVoice();returnTo.playing=false;back(false);main.pause();paint(true);return}
 if(task){back(true);return}
 if(main.paused)start();else {main.pause();paint()}
}
function jump(t,play=!main.paused||!!returnTo?.playing){
 comparison=null;leave();returnTo=null;progress=bound(t,0,length());main.currentTime=progress
 attempted=new Set(gates.map((_,i)=>i).filter(i=>stopAt(i)<=t));sidebar();paint(true)
 if(play)start();else main.pause()
}
function changeVoice(n,newLang=false){
 let previous=comment?.id,wasOk=comment?.pose===3;let q=phase(progress),prev=!main.paused,before=returnTo&&phase(returnTo.time),last=ended,replay=callback!==null
 if(replay||comment)stopVoice()
 if(n!=='zh'){enTrack=n;save('voice',n)}
 if(newLang){zh=n==='zh';save('lang',zh?'zh':'en');if(!fixedSubs)cc=+zh}
 v=n;progress=tickAt(q);if(returnTo)returnTo.time=tickAt(before)
 main.src='audio/'+v+(tracks[v].silent?'.wav':'.mp3');main.currentTime=progress;main.playbackRate=rate
 actor=-1;head();sidebar();paint(true)
 if(task?.lobby)entry(task.victory,true);else if(task?.briefing)showBriefing(true)
 if(task)say(previous||taskID(),wasOk&&!task.won&&!task.lobby,!wasOk)
 else if(prev)start();if(last)end(true)
}
function end(instant=false){
 main.pause();progress=length();ended=true;paint(true)
 by('menu').hidden=true;by('end').innerHTML=Impact.outro();by('end').hidden=false;Impact.start(instant)
}
function loop(now){
 cinema(now)
 if(!task&&!main.paused&&!ended){
  let t=main.currentTime
  let hit=gates.findIndex((_,i)=>!attempted.has(i)&&stopAt(i)<=t&&progress<=stopAt(i)+.05)
  if(hit>=0&&by('pause').checked)enter('lab',hit,true)
  else {progress=t;paint()}
 }
 requestAnimationFrame(loop)
}
function menu(id){
 let m=by('menu');if(!m.hidden&&m.dataset.id===id){m.hidden=true;return}
 m.dataset.id=id;m.hidden=false
 let names=id==='voice'?Object.entries(voices).filter(([k])=>tracks[k]).map(([k,a])=>[k,txt(a)]):id==='captions'?[[-1,T('Off','关闭')],...langs.slice(0,book[0].lines.length).map((l,i)=>[i,l])]:[.75,1,1.25,1.5,2].map(r=>[r,r+'×'])
 m.innerHTML='<small>'+by(id).title+'</small>'+names.map(([k,w])=>button('choose:'+id+':'+k,w+(k===({voice:v,captions:cc,rate})[id]?I('check',15):''),k===({voice:v,captions:cc,rate})[id]?'on':'')).join('')
}
function expanded(){return !!window.Handset?.focused||!!document.fullscreenElement||player.classList.contains('max')}
function fullscreen(){
 if(window.Handset?.toggleScreen())return
 if(document.fullscreenElement)document.exitFullscreen()
 else if(player.requestFullscreen&&!player.classList.contains('max'))player.requestFullscreen().catch(()=>{player.classList.add('max');head()})
 else {player.classList.toggle('max');head()}
}
document.onfullscreenchange=()=>{head();sizeStage()}
document.onclick=e=>{
 const b=e.target.closest('button'),id=b?.id,a=b?.dataset.action
 if(['voice','captions','rate'].includes(id)){menu(id);return}
 by('menu').hidden=true
 if(!b)return
 if(b.dataset.lab){act(b.dataset.lab);return}
 if(id==='listen'&&task){if(muted){main.muted=coach.muted=muted=false;head()}say(spoken||taskID(),!!callback||(locked&&!task.won),true);return}
 if(id==='play')toggle()
 if(id==='back')jump(progress-10*rate)
 if(id==='en'||id==='zh')changeVoice(id==='en'?enTrack:'zh',true)
 if(id==='wide')fullscreen()
 if(id==='mute'){muted=!muted;main.muted=coach.muted=muted;head();if(!muted&&task)say(comment?.id||taskID(),!!callback||(locked&&mode==='practice'),true)}
 if(id==='try'){if(task)back();else enter('lab',nearestLab(segment(progress)))}
 if(id==='close')$('dialog').close()
 if(id==='portrait'){openMentorProfile();return}
 if(!a)return
 if(a==='reference'&&task&&course.given){
  const s=task.spec,now=measure(s,task.values)
  const body=Object.entries(s.vars).map(([key,[lo,hi]])=>{
    const cur=task.values[key]
    return [...new Set([cur,cur-1,cur+1])].filter(x=>x>=lo&&x<=hi).map(n=>{
     const list=measure(s,{...task.values,[key]:n})
     return '<tr class="'+(n===cur?'present':'')+'"><th>'+esc(key)+' '+n+'</th>'+list.map(r=>'<td>'+esc(r[1])+'</td>').join('')+'</tr>'
    }).join('')
  }).join('')
  by('bio').innerHTML='<h2 id="personName">'+T('Bench reference','实验数据')+'</h2><p id="personBrief" class="dataFacts">'+esc(txt(course.given))+'</p><p>'+T('One change at a time. Shaded rows show your current values.','每次只改变一项，底色标明当前档位。')+'</p><div class="dataGrid"><table><tr><th>'+T('Control','调节项')+'</th>'+now.map(r=>'<th>'+esc(r[0])+'</th>').join('')+'</tr>'+body+'</table></div>'
  showReading('reference');return
 }
 if(a==='startFilm'){start();return}
 if(a.startsWith('choose:')){
  let [,sel,value]=a.split(':')
  if(sel==='voice')changeVoice(value)
  else if(sel==='captions'){cc=+value;fixedSubs=true;head();sidebar();paint(true)}
  else{rate=+value;main.playbackRate=coach.playbackRate=main.defaultPlaybackRate=coach.defaultPlaybackRate=rate;head();if(!task?.advanced&&tab!==2)sidebar();paint(true)}
 }else if(a.startsWith('go'))jump(times()[course.chapters[+a.slice(2)].at])
 else if(a.startsWith('job'))enter('lab',+a.slice(3))
 else if(a.startsWith('sentence'))jump(times()[+a.slice(8)])
 else if(a.startsWith('tab')){tab=+a.slice(3);sidebar()}
 else if(a==='mark'){let field=$('textarea');field.value+=(field.value?'\n':'')+'['+fmt(progress)+'] ';field.oninput({target:field});field.focus()}
 else if(a.startsWith('practice'))enter('practice',+a.slice(8)||0)
 else if(a==='challenge')enter('challenge',-1)
 else if(a.startsWith('level'))enter('challenge',Number(a.slice(5)))
 else if(a==='victory'){enter('challenge',-1);task.victory=true;entry(true);say(course.levels[2].ok,false,true)}
 else if(a==='motion')Impact.toggleMotion()
 else if(a==='intro')Impact.toggleIntro()
 else if(a==='launch'&&task?.briefing){task.briefing=false;enter('challenge',2,false,true)}
 else if((a==='hint'||a==='detail')&&task&&!task.won&&!task.briefing&&!locked){
  const id=Tutor.ask(task,a==='detail')
  if(id)say(id,false,true)
  else{stopVoice();spoken='';paint(true)}
 }
 else if(a.startsWith('cmd:'))runCmd(a.slice(4))
 else if(a==='reset')act('reset')
 else if(a==='return')back()
 else if(a==='replay'){done.clear();head();jump(0,true)}

}
function point(e){let o=new DOMPoint(e.clientX,e.clientY).matrixTransform(view.getScreenCTM().inverse());return [o.x,o.y]}
view.onpointerdown=e=>{
 if(!task&&!ended&&e.button===0&&e.target.closest('[data-grip]')){enter('lab',nearestLab(segment(progress)));return}
 if(!task||locked||task.won||drag||e.button!==0)return
 const hit=e.target.closest('[data-act]')?.dataset.act
 if(hit){act(hit,point(e));return}
 if(!e.target.closest('[data-grip]'))return
 e.preventDefault();stopVoice();view.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,at:point(e),rail:e.target.closest('[data-grip]').dataset.rail,start:{...task,values:{...task.values}},grip:e.target.closest('[data-grip]')?.dataset.grip}
 ;Lab.move(task,point(e),drag);version++;paint()
}
view.onpointermove=e=>{if(drag&&e.pointerId===drag.id&&task){
 Lab.move(task,point(e),drag);version++;paint()
}}
view.onpointerup=e=>{if(drag&&e.pointerId===drag.id&&task){Lab.move(task,point(e),drag);drag=null;act('release',point(e))}}
function cancelDrag(){
 if(!drag||!task)return
 stopVoice()
 // Retain the object referenced by the round history when a second finger arrives.
 for(const k of Object.keys(task))if(!(k in drag.start))delete task[k]
 Object.assign(task,drag.start);drag=null;version++;paint(true)
}
view.onpointercancel=cancelDrag
by('progress').oninput=e=>jump(+e.target.value)
by('pause').onchange=e=>{save('pause',e.target.checked?'yes':'no');if(mode==='lab'&&!e.target.checked)back(true)}
document.onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'){by('menu').hidden=true;if(window.Handset?.escape())return;else if(player.classList.contains('max'))fullscreen();else if(task&&!expanded())back();return}
 if(e.target.closest('input,textarea,button'))return
 if(e.target.closest?.('.ss-dialog'))return
 if(e.code==='Space'&&(mode==='film'||mode==='lab')){e.preventDefault();toggle()}
 if(!task&&e.key.startsWith('Arrow'))jump(progress+rate*({'ArrowRight':5,'ArrowLeft':-5}[e.key]||0))
}
main.onended=()=>{if(!task)end()}
main.onerror=()=>{by('cc').textContent=T('Audio unavailable. Check the local audio directory.','音轨读取失败，请检查本地 audio 目录。')}
main.defaultPlaybackRate=coach.defaultPlaybackRate=main.playbackRate=coach.playbackRate=rate
by('listen').hidden=false
by('pause').checked=read('pause')!=='no'
main.src='audio/'+v+(tracks[v].silent?'.wav':'.mp3')
view.setAttribute('aria-label',txt(Lab.title))
District.init();head();sidebar();sizeStage();pocket.addEventListener('change',sizeStage);requestAnimationFrame(loop)
const entryMode=params.get('view'),experiment=gates.findIndex(g=>g.id===params.get('try'))
if(entryMode==='end')end()
else if(entryMode==='challenge')enter(entryMode,bound((Number(params.get('case'))||0)-1,-1,2)|0)
else if(entryMode==='practice')enter(entryMode,0)
else if(experiment>=0){jump(stopAt(experiment),false);enter('lab',experiment)}
else if(Number(params.get('t'))>0)jump(Number(params.get('t')),false)
window.Studio={
 get state(){return {mode,progress,duration:length(),voice:v,actor,cc,stage:task?.i,won:task?.won,values:task?.values,ended,locked}},
 frame(t){main.pause();progress=bound(t,0,length());paint(true)},seek(t,run=true){jump(t,run)}
}
