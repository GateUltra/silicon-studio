/* Counterfactual exercise. Count the entire finite slice, or refuse a misleading sample. */
(window.StudioDocks??=[]).push(function tutor(z,bar){
 if(z.i!==2)return
 const s=z.spec,keys=Object.keys(s.vars),ways=keys.reduce((p,k)=>p*(1+s.vars[k][1]-s.vars[k][0]),1)
 const candidates=keys.filter(k=>ways/(1+s.vars[k][1]-s.vars[k][0])<=20000)
 if(!candidates.length)return
 const open=document.createElement('button')
 open.className='ss-eco';open.textContent=T('Change order','变更复核');bar.append(open)
 open.onclick=e=>{
  e.stopPropagation()
  const dlg=document.createElement('dialog');dlg.className='ss-dialog ss-change';player.append(dlg)
  dlg.setAttribute('aria-label',open.textContent)
  let k=candidates[0],val,history=[]
  function change(){
   const [lo,hi]=s.vars[k]
   val=z.values[k]===hi?lo:z.values[k]+1
   ask()
  }
  function ask(){
   dlg.innerHTML='<button data-op="close" style="float:right">'+T('Close','关闭')+' ×</button><small>ECO / '+esc(s.id)+'</small><h2>'+T('One setting is frozen','如果有一个参数不能改')+'</h2><p>'+esc(txt(s.goal))+'</p><label>'+T('Lock','锁定')+' <select aria-label="Variable">'+candidates.map((x,i)=>'<option value="'+i+'" '+(x===k?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select> = <input type="number" min="'+s.vars[k][0]+'" max="'+s.vars[k][1]+'" step="1" value="'+val+'" aria-label="Value"></label><p>'+T('Can the remaining settings satisfy all measured rules? Predict first. This does not submit your lab.','其余参数能否让本阶段全部读数达标？先预测，复核不会代交实验。')+'</p><button data-op="yes">'+T('Feasible','仍然可行')+'</button> <button data-op="no">'+T('Infeasible','不可行')+'</button><article aria-live="polite"></article><p class="past">'+history.slice(-3).map(esc).join(' · ')+'</p>'
   const select=dlg.querySelector('select'),input=dlg.querySelector('input')
   select.onchange=()=>{k=candidates[+select.value];change()}
   input.oninput=()=>{dlg.querySelector('article').textContent=''}
  }
  dlg.onclick=e=>{
   e.stopPropagation()
   const op=e.target.dataset.op
   if(op==='close')return dlg.close()
   if(!['yes','no'].includes(op))return
   const input=dlg.querySelector('input')
   if(input.value===''||!input.reportValidity())return
   val=+input.value
   const v={...z.values,[k]:val},free=keys.filter(x=>x!==k)
   let count=0,pass=0,fail=new Map(),nearest=Infinity,least=Infinity,bind=[]
   function recurse(i){
    if(i<free.length){
     const n=free[i],[lo,hi]=s.vars[n]
     for(let j=lo;j<=hi;j++){v[n]=j;recurse(i+1)}
     return
    }
    count++
    const rows=Outcome.rows(s,v),bad=Outcome.tests(rows).filter(r=>!r[2])
    for(const [name] of bad)fail.set(name,(fail.get(name)||0)+1)
    if(!bad.length){pass++;nearest=Math.min(nearest,free.filter(n=>z.values[n]!==v[n]).length)}
    if(bad.length<least){least=bad.length;bind=bad.map(r=>r[0])}
   }
   recurse(0)
   const correct=(op==='yes')===(pass>0),worst=[...fail.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4)
   history.push(k+'='+val+'  '+pass+'/'+count+(correct?' ✓':' ×'))
   const detail=pass?T('Fewest other settings to change','其余参数至少还需改变')+' '+nearest:T('Fewest failed checks','最少未达标项数')+' '+least+' · '+T('One closest case fails','一个最近方案未通过')+' '+bind.join(' / ')
   dlg.querySelector('article').innerHTML='<b>'+T(correct?'Prediction confirmed':'Revisit your prediction',correct?'预测正确':'需要修正预测')+' · '+pass+' / '+count+' '+T('feasible','组可行')+'</b><p>'+esc(detail)+'</p>'+worst.map(([name,n])=>'<div>'+esc(name)+' · × '+n+' <meter min="0" max="'+count+'" value="'+n+'"></meter></div>').join('')+'<small>'+T('Counts include overlapping failures. Each point tested once.','逐组检验，多个判据可能同时失败。')+'</small>'
  }
  dlg.onclose=()=>dlg.remove();change();dlg.showModal()
 }
})
