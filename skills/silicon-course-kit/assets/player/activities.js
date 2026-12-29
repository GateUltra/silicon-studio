'use strict'
const mentorProfiles=Object.fromEntries(course.mentors.map(m=>[m.name[0],m]))
const exercises=[...course.gates,...course.practice,...course.levels,...(course.extensions||[])]
const specById=id=>exercises.find(s=>s.id===id)
const initial=s=>Object.fromEntries(Object.entries(s.vars).map(([k,v])=>[k,v[2]]))
const make=s=>({spec:s,values:initial(s),history:[],won:false,hint:0})
function measure(s,v){return Outcome.rows(s,v)}
function setValue(z,key,val){
 const f=z.spec.vars[key]
 if(f&&Number.isFinite(val))z.values[key]=bound(Math.round(val),f[0],f[1])
}
function update(z,a,pt){
 const s=z.spec,old=z.values
 z.values={...old}
 if(a.startsWith('cmd:'))a=a.slice(4)
 if(a==='undo'){z.values=z.history.pop()||old;return}
 if(a==='report'){
  const file=new Blob([JSON.stringify({course:course.id,activity:s.id,design:old,checks:measure(s,old),evidence:Director.evidence?.(s,Outcome.full(s,old)),previous:z.nominal,trials:z.trials},null,2)],{type:'application/json'})
  const link=document.createElement('a');link.download=s.id+'-review.json';link.href=URL.createObjectURL(file);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return
 }
 if(a==='check'){
  const rows=measure(s,old),ok=Outcome.pass(rows)
  if(z.advanced){
   const record={id:s.id,design:old,checks:rows,pass:ok,evidence:Director.evidence?.(s,Outcome.full(s,old))}
   z.trials=[...(z.trials||[]).slice(-39),record]
   if(ok&&s.compare&&!z.trials.some(t=>t.id===s.id&&(!s.compareValid||t.pass)&&!Outcome.same(t.design,old))){
    z.compareNeeded=true;z.error=true;return [s.compare,false]
   }
   z.compareNeeded=false
   if(ok&&s.follow){
    z.nominal=record
    const next=make(specById(s.follow))
    const carry=s.carry??Object.keys(next.values).every(k=>Object.hasOwn(old,k))
    if(carry)for(const [k,[lo,hi]] of Object.entries(next.spec.vars)){
     if(Object.hasOwn(old,k)&&old[k]>=lo&&old[k]<=hi)next.values[k]=old[k]
    }
    Object.assign(z,next,{error:false,transition:true})
    sidebar()
    return [s.ok,false,true]
   }
  }
  z.error=!ok
  return [ok?s.ok:(Director.retry?.(s,Outcome.full(s,old),rows)||s.retry),ok]
 }
 const [op,k,n]=a.split(' ')
 if(op==='set')setValue(z,k,Number(n))
 else if(op==='add')setValue(z,k,old[k]+Number(n))
 else if(a!=='release')Director.action?.(z,a,pt)
 if(a!=='release'&&JSON.stringify(old)!==JSON.stringify(z.values))z.history.push(old)
 if(z.history.length>100)z.history.shift()
 z.error=false;z.hint=0;z.transition=false;z.compareNeeded=false
 if(a==='release'&&z.mode==='lab'&&Outcome.pass(measure(s,z.values)))return [s.ok,true]
}
function draw(z,frame,p,q){
 const s=z?.spec||specById(frame.model),values=z?.values||initial(s)
 if(!z)for(const [k,val] of Object.entries(frame.values||{}))values[k]=Array.isArray(val)?lerp(val[0],val[1],ease((p-.07)/.82)):val
 const info={spec:s,values:Outcome.full(s,values),rows:measure(s,values),frame,p,q,task:z}
 return Instruments.bg()+(Director.draw?.(info,Instruments)??Instruments.generic(info))
}
function controls(z){
 if(z.won){
  const n=z.advanced?(z.i<2?'level'+(z.i+1):District.next()):'next'
  return '<strong>'+T('Accepted','通过验收')+' ✓</strong>'+ctrl('report',T('Report','下载报告'))+button('reset',T('Retry','重做'))+
    (n==='next'?ctrl('next',T('Continue','下一步'),'solid'):button(n,n==='victory'?T('Finish','完成'):T('Next lab','下一关'),'solid'))
 }
 const keys=Object.keys(z.spec.vars)
 const steps=keys.map(k=>'<span class="step">'+ctrl('add '+k+' -1','−','dec')+'<b>'+esc(k)+(course.edition>=3?' '+z.values[k]:'')+'</b>'+ctrl('add '+k+' 1','+','inc')+'</span>').join('')
 return (Director.controls?.(z,steps)??steps)+(course.given?button('reference',T('Data','查表'),'outline'):'')+(z.advanced?ctrl('undo',I('undo',15)+T('Undo','撤回')):button('hint',I('hint',14)+T('Hint','提示')))+ctrl('check',T('Check','验收'),'solid')
}
const Lab={
 tag:course.tag,title:course.title,hard:course.hard,names:course.mentors.map(m=>m.name),roles:course.mentors.map(m=>m.role),
 chapters:course.chapters.map(c=>c.title),jobs:course.gates.map(g=>g.title),practice:course.practice.map(g=>g.title),
 create:(mode,i)=>make(mode==='practice'?course.practice[i]:course.gates[i]),art:draw,tools:controls,
 hint:z=>esc(txt(z.spec.goal)),prompt:z=>txt(z.spec.goal),
 thumb(i){
  if(Director.thumb)return Director.thumb(i,Instruments)
  const {line,box,dot,ink,amber,slate,pine}=Instruments
  const first=course.chapters[i].at,idx=Math.min(first+1,course.book.length-1),model=specById(course.book[idx].model)
  if(Director.draw&&model){
   const svg=draw(null,course.book[idx],.85,idx+.85).replaceAll('id="pitch"','id="pitch'+i+'"').replaceAll('url(#pitch)','url(#pitch'+i+')').replaceAll(/die(\d+)/g,'mini'+i+'-die$1').replaceAll('data-grip=','data-preview=').replaceAll('data-act=','data-preview-act=')
   return '<svg width="60" height="42" viewBox="21 18 570 330" preserveAspectRatio="xMidYMid meet" style="pointer-events:none">'+svg+'</svg>'
  }
  const n=15+i%4*9
  return box(2,3,56,36,'#e3f2e1','#bed2bd',6)+line(8,27,n,27,slate,5)+line(n,27,n,13,slate,5)+line(n,13,50,13,slate,5)+dot(9,27,5,amber,ink)+dot(50,13,5,amber,ink)+box(n-4,16,8,8,'#fff1bf',pine,2)
 },
 act:update,
 move(z,pt,d){
  if(!d.saved){z.history=[...z.history,d.start.values];d.saved=true}
  z.values={...d.start.values};z.hint=0
  if(!Director.drag?.(z,pt,d))setValue(z,d.grip,lerp(z.spec.vars[d.grip]?.[0],z.spec.vars[d.grip]?.[1],(pt[0]-207)/273))
 }
}
const District=(()=>{
 let round=new Set(),earned=new Set()
 function init(){try{earned=new Set(JSON.parse(read('earned')||'[]'))}catch{}}
 function award(z){round.add(z.i);earned.add(z.i);save('earned',JSON.stringify([...earned]))}
 function next(){const k=course.levels.findIndex((_,i)=>!round.has(i));return k<0?'victory':'level'+k}
 function side(z){
  const tabs=course.levels.map((s,i)=>button('level'+i,'<b>'+pad(i+1)+'</b><span>'+esc(txt(s.title))+'</span><small>'+(round.has(i)?'✓':earned.has(i)?T('Best ✓','曾通过'):['I','II','III'][i])+'</small>','level'+(i===z.i?' now':'')+(round.has(i)?' cleared':''))).join('')
  const bars=course.levels.map((_,i)=>'<i class="'+(round.has(i)?'cleared':'')+'"></i>').join('')
  const rail='<div class="coursepath"><div class="progressLine"><strong>'+T('This round','本轮进度')+'</strong><b>'+round.size+' / 3</b></div><div class="districtProgress">'+bars+'</div>'+tabs+'</div>'
  if(z.lobby||z.briefing)return rail+'<div class="goal"><h3>'+esc(txt(course.hard))+'</h3>'+course.levels.map((s,i)=>'<p><b>'+pad(i+1)+' </b> '+esc(txt(s.goal))+'</p>').join('')+'</div>'
  return rail+'<section class="goal"><p>'+esc(txt(z.spec.goal))+'</p><div id="checks" aria-live="polite"></div><div class="actionline">'+button('hint',I('hint',16)+T('Ask mentor','导师提示'),'outline')+button('reset',I('undo',15)+T('Reset','重置'))+'</div><details class="console"><summary>'+T('Command console','命令台')+' · Tab ↹</summary><input id="cmd" autocomplete="off" spellcheck="false" aria-label="Command" placeholder="set …"><div class="cmd"></div><div id="response"></div></details></section>'
 }
 function lobby(win){
  return '<canvas id="districtScene" aria-hidden="true"></canvas>'+Impact.switchMotion()+'<div class="entryCopy"><small>'+(win?T('ALL THREE APPROVED','三关通过'):T('DESIGN CHALLENGE   /   01—03','设计挑战   /   01—03'))+'</small><h3>'+esc(txt(course.hard))+'</h3><p>'+esc(win?txt(course.replies[course.levels[2].ok].lines):txt(course.outro.invite))+'</p>'+button(win?'return':'level0',(win?T('Back to class','返回课堂'):T('Start lab 01','进入第一关'))+I('arr',17),'amber')+'</div>'
 }
 const metrics=z=>measure(z.spec,z.values)
 function checks(z){
  if(!z||z.lobby||z.briefing||!by('checks'))return
  const rows=metrics(z),checks=Outcome.tests(rows)
  const last=z.trials?.findLast(t=>t.id===z.spec.id&&t.checks)
  const comparison=last&&!Outcome.same(last.design,z.values)?'<div class="lastTrial">'+T('Last check','上次验收')+' · '+esc(last.checks.map(r=>r[1]).join('  /  '))+'</div>':''
  by('liveChecks').innerHTML=rows.map(([k,v,ok])=>'<span class="'+(ok?'good':'')+'">'+esc(k)+' <b>'+esc(v)+(ok===true?' ✓':'')+'</b></span>').join('')
  by('checks').innerHTML=comparison+'<div class="passLabel '+(z.won?'approved':'')+'">'+(z.won?T('Approved','已验收'):z.compareNeeded?T('Submit a different trial','还需提交另一方案'):Outcome.pass(rows)?T('Ready to submit','已达标，请提交'):T('Passed ','已达标 ')+checks.filter(r=>r[2]).length+' / '+checks.length)+'</div>'+rows.map(([k,v,ok])=>'<div class="checkline '+(ok?'green':'')+'"><i>'+(ok===null?'·':ok?'✓':'○')+'</i>'+esc(k)+'<b>'+esc(v)+'</b></div>').join('')
 }
 function commandList(z){
  return ['check', 'undo',...(Director.commands?.(z)||[]),...Object.entries(z.spec.vars).flatMap(([k,[lo,hi]])=>Array.from({length:hi-lo+1},(_,i)=>'set '+k+' '+(lo+i)))]
 }
 return {init,beginRound(){round.clear()},award,next,side,lobby,metrics,checks,tools:controls,commandList,
  create(i){return {...make(course.levels[Math.max(0,i)]),advanced:true,lobby:i<0}},
  instruction:z=>txt(z.spec.goal),title:z=>txt(z.lobby?course.hard:z.spec.title)}
})()
const Tutor={
 ask(z,deep){
  const clues=Director.hints?.(z.spec,Outcome.full(z.spec,z.values),measure(z.spec,z.values))||z.spec.hints
  z.hint=Math.min(clues.length,deep?Math.max(2,z.hint+1):z.hint+1)
  return z.clue=clues[z.hint-1]
 },
 display(z){
  const el=by('compass')
  el.hidden=!(z&&!z.won&&!z.lobby&&!z.briefing&&(z.hint||z.advanced&&z.i===2))
  if(!el.hidden){
   const probe=course.edition>=3&&z.hint>=2?Outcome.suggestion(z.spec,z.values,z.trials):''
   el.innerHTML='<span>'+esc(z.hint?txt(course.replies[z.clue].lines):txt(z.spec.goal))+(probe?'<strong class="trialEstimate">'+esc(probe)+'</strong>':'')+'</span>'+button(z.hint?'detail':'hint',I('hint',15)+T(z.hint?'More detail':'Hint',z.hint?'详细提示':'提示'),'coachMore')
  }
 }
}
