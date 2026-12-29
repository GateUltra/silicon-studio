'use strict'
const labels={concept:['Concept','概念'],calculate:['Calculate','计算'],predict:['Predict','预测'],debug:['Diagnosis','排错'],operate:['Try it','操作'],engineering:['Decision','工程判断']}
const spec=q=>course.gates.concat(course.practice,course.levels).find(s=>s.id===q.answer.model)
const live=q=>q.type==='operate',multi=q=>Array.isArray(q.answer),key='silicon-course-kit.quiz.'+course.id+'.'+course.version
const initial=q=>live(q)?Object.fromEntries(Object.entries(spec(q).vars).map(([k,r])=>[k,r[2]])):multi(q)?[]:null
// If the author put every correct response first, rotate only the displayed order.
// Answer IDs, the saved student record, retries and the independent key stay stable.
function choicesFor(q){
 const list=q.choices.map((o,i)=>[o,i])
 const singles=bank.filter(x=>x.choices&&!multi(x))
 if(course.edition>=4&&!multi(q)&&singles.length>=3&&singles.every(x=>x.answer===singles[0].answer)){
  const start=(singles.indexOf(q)+1)%list.length
  return list.slice(start).concat(list.slice(0,start))
 }
 return list
}
function grade(q,a){
 if(live(q))return a&&Object.entries(spec(q).vars).every(([k,[lo,hi]])=>Number.isInteger(a[k])&&a[k]>=lo&&a[k]<=hi)&&Outcome.pass(Outcome.rows(spec(q),a))
 if(multi(q))return Array.isArray(a)&&JSON.stringify(q.answer)===JSON.stringify(a)
 return a!==null&&String(a).trim()!==''&&Number.isFinite(Number(a))&&Math.abs(Number(a)-q.answer)<=(q.tolerance??.00001)
}
let order=bank.map((_,i)=>i),index=0,answers=[],temp,submitted=false,all=[],history=[]
function restore(){
 try{const r=JSON.parse(localStorage.getItem(key)??localStorage.getItem('factory-quiz.'+course.id+'.'+course.version));if(r&&r.order?.every(i=>bank[i])&&r.order.length&&r.index<=r.order.length){
  order=r.order;index=r.index;answers=r.answers;history=r.history;submitted=r.submitted;all=r.all
 }}catch{}
}
function persist(){try{localStorage.setItem(key,JSON.stringify({order,index,answers,history,submitted,all}))}catch{}}
function start(list,fresh=false){order=list;index=0;submitted=false;answers=[];if(fresh){history=[];all=[]}persist();show()}
function given(q){
 const data=q.given||materials.given
 return data?'<div class="given"><b>'+T('Given','已知条件')+'</b> '+esc(txt(data))+'</div>':''
}
function explain(q,a){
 if(!live(q))return esc(txt(q.why))
 const v=a.input,s=spec(q),own=Outcome.reading(s,v)
 const other=!Outcome.same(v,q.answer.solution)
 return '<b>'+T('Your design','你的方案')+'</b>　'+esc(own)+'<br>'+(other?T('One reference solution · ','参考方案之一 · '):'')+esc(txt(q.why))
}
function question(q){
 if(live(q))return '<svg id="board" role="img" aria-label="'+esc(txt(spec(q).title))+'" viewBox="0 0 896 366"></svg><div class="knobs">'+Object.entries(spec(q).vars).map(([k,[lo,hi]])=>'<label>'+k+' <input type="range" data-k="'+k+'" min="'+lo+'" max="'+hi+'" value="'+temp[k]+'"><output>'+temp[k]+'</output></label>').join('')+'</div>'
 if(q.choices)return '<div class="choices">'+choicesFor(q).map(([o,i])=>'<label><input type="'+(multi(q)?'checkbox':'radio')+'" name="answer" value="'+i+'" '+((multi(q)?temp.includes(i):temp===i)?'checked':'')+'><span>'+esc(txt(o))+'</span></label>').join('')+'</div>'
 return '<input id="number" type="number" step="any" placeholder="'+T('Enter a number','输入数值')+'" aria-label="'+T('Answer','作答')+'" value="'+esc(temp??'')+'" required>'
}
function drawLive(q){
 const s=spec(q),rows=Outcome.rows(s,temp)
 $('#board').innerHTML=Instruments.bg()+Director.draw({spec:s,values:Outcome.full(s,temp),rows,task:{spec:s,values:temp},p:0,q:q.beat},Instruments)
}
function setValue(z,key,value){
 const [lo,hi]=z.spec.vars[key]
 z.values[key]=bound(Math.round(value),lo,hi)
}
function dragBoard(q){
 const el=$('#board'),s=spec(q)
 let state
 function apply(e){
  if(!state||state.id!==e.pointerId||submitted)return
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse())
  const z={spec:s,values:temp}
  if(!Director.drag?.(z,[p.x,p.y],state)){
   const [lo,hi]=s.vars[state.grip]
   setValue(z,state.grip,lerp(lo,hi,(p.x-207)/273))
  }
  for(const input of main.querySelectorAll('.knobs input'))input.nextElementSibling.value=input.value=temp[input.dataset.k]
  drawLive(q)
 }
 el.onpointerdown=e=>{
  const grip=e.target.closest('[data-grip]')?.dataset.grip
  if(!grip||submitted)return
  e.preventDefault();el.setPointerCapture(e.pointerId)
  state={id:e.pointerId,grip,rail:e.target.closest('[data-grip]').dataset.rail,start:{values:{...temp}}}
  apply(e)
 }
 el.onpointermove=apply;el.onpointerup=el.onpointercancel=()=>state=null
}
function show(){
 if(index>=order.length)return done()
 const i=order[index],q=bank[i],a=answers[index],ok=a?.pass
 temp=submitted?a.input:initial(q)
 main.innerHTML='<section class="quiz">'+stamp(course.code+'  /  '+txt(labels[q.type]),T('CHECKPOINT','课堂测验')+'　'+(index+1)+' / '+order.length)+'<progress max="'+order.length+'" value="'+(index+Number(submitted))+'"></progress><form><fieldset '+(submitted?'disabled':'')+'><legend>'+esc(txt(q.ask))+'</legend>'+given(q)+question(q)+'</fieldset><div id="feedback" aria-live="polite">'+(submitted?'<div class="response '+(ok?'ok':'fail')+'"><b>'+(ok?T('Correct','回答正确'):T('Review this step','本题未通过'))+'</b><p>'+explain(q,a)+'</p><a target="_blank" rel="noopener" href="'+href('player','&t='+times[q.beat])+'">'+T('Review at ','回看 ')+fmt(times[q.beat])+' ↗</a></div>':'')+'</div><div class="actions"><button id="submit" class="go">'+(submitted?(index+1<order.length?T('Next','下一题'):T('Results','查看结果')):T('Check answer','提交答案'))+'　→</button><button id="restart" type="button">'+T('Restart','重新开始')+'</button></div></form></section>'
 if(live(q)){drawLive(q);dragBoard(q);for(const n of main.querySelectorAll('input'))n.oninput=()=>{temp[n.dataset.k]=+n.value;n.nextElementSibling.value=n.value;drawLive(q)}}
 $('#restart').onclick=()=>{if(!history.length||confirm(T('Clear this quiz attempt?','清空本次测验记录？')))start(bank.map((_,i)=>i),true)}
 $('form').onsubmit=e=>{
  e.preventDefault()
  if(submitted){index++;submitted=false;persist();show();return}
  if(q.choices){
   const selected=Array.from(main.querySelectorAll('input:checked'),r=>+r.value)
   if(!selected.length){$('#feedback').textContent=T('Choose an option.','请先选择。');return}
   temp=multi(q)?selected.sort((a,b)=>a-b):selected[0]
  }else if(!live(q))temp=$('#number').valueAsNumber
  const entry={id:q.id,type:q.type,input:temp,pass:grade(q,temp)}
  answers[index]=entry;history.push(entry);all[i]=entry;submitted=true;persist();show();$('#submit').focus()
 }
}
function done(){
 const wrong=bank.map((q,i)=>all[i]?.pass?-1:i).filter(i=>i!==-1),score=bank.length-wrong.length
 main.innerHTML='<section class="quiz">'+stamp(course.code,T('REVIEW','成绩单'))+'<h1>'+score+' / '+bank.length+'</h1><p>'+T('Latest result per question. Every attempt is included in the download.','每题采用最近一次结果，下载记录包含历次作答。')+'</p><div class="actions">'+(wrong.length?'<button id="retry" class="go">'+T('Retry missed questions','重练错题')+'</button>':'')+'<button id="download" class="alt">'+T('Save report','下载成绩单')+'</button><button id="again">'+T('Try again','重做整卷')+'</button></div><ol class="review">'+bank.map((q,i)=>'<li class="'+(all[i]?.pass?'ok':'fail')+'"><details><summary>'+(all[i]?.pass?'✓ ':'✗ ')+esc(txt(q.ask))+'</summary><p>'+explain(q,all[i])+'</p>'+jump(q.beat,fmt(times[q.beat]))+'</details></li>').join('')+'</ol></section>'
 $('#again').onclick=()=>start(bank.map((_,i)=>i),true)
 if(wrong.length)$('#retry').onclick=()=>start(wrong)
 $('#download').onclick=()=>{
  const a=document.createElement('a');a.download=course.id+'-quiz.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify({course:course.id,version:course.version,score,total:bank.length,latest:all,attempts:history},null,2)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
}
restore();show()
