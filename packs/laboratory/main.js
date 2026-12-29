/* A reversible engineering scratchpad. It never writes to the course scoring state. */
(window.StudioDocks??=[]).push(function mount(z,bar){
 if(z.won)return
 const trigger=document.createElement('button')
 trigger.className='ss-lens';trigger.textContent=T('Design sweep','参数扫描')
 bar.append(trigger)
 trigger.onclick=e=>{
  e.stopPropagation()
  const s=z.spec,base={...z.values},keys=Object.keys(s.vars),dlg=document.createElement('dialog')
  let k=keys[0],a=base,b={...base},snapshot=[],min=0
  dlg.className='ss-dialog ss-sweep'
  dlg.setAttribute('aria-label',trigger.textContent)
  player.append(dlg)
  const read=v=>Outcome.rows(s,v)
  const line=v=>Object.entries(v).map(([n,x])=>n+'='+x).join('  ')
  const good=rows=>Outcome.tests(rows).filter(r=>r[2]).length
  const cell=r=>'<td class="'+(r[2]===null?'':r[2]?'pass':'fail')+'">'+(r[2]===null?'':r[2]?'✓ ':'× ')+esc(r[1])+'</td>'
  function paintDesk(){
   const [lo,hi]=s.vars[k],end=Math.min(hi,min+15),list=[]
   for(let i=min;i<=end;i++){const d={...b,[k]:i};list.push({d,r:read(d)})}
   const rows=read(b),prior=read(a),total=Outcome.tests(rows).length
   dlg.innerHTML='<div class="ss-header"><small>EDA / '+esc(course.code)+' &nbsp; • &nbsp; '+esc(s.id)+'</small><button data-op="close">'+T('Close','关闭')+' ×</button></div><h2>'+T('One variable at a time','单变量灵敏度扫描')+'</h2><p>'+esc(txt(s.goal))+'</p><div class="ss-choices">'+keys.map((n,i)=>'<button data-key="'+i+'" aria-pressed="'+(k===n)+'">'+esc(n)+' = '+b[n]+'</button>').join('')+'</div><p>'+T('Rules met per setting. Pick a column to preview.','柱高表示满足的规则数。点一列试算。')+'</p><div class="ss-strip">'+list.map(({d,r})=>'<button data-n="'+d[k]+'" aria-pressed="'+(d[k]===b[k])+'"><small>'+good(r)+'/'+total+'</small><i style="height:'+Math.round(good(r)*44/total+3)+'px" class="'+(Outcome.pass(r)?'ss-green':'')+'"></i><b>'+d[k]+'</b></button>').join('')+'</div><div class="ss-choices">'+(min>lo?'<button data-op="prev">←</button>':'')+(end<hi?'<button data-op="next">→</button>':'')+'</div><div class="ss-compare"><span>A &nbsp; '+esc(line(a))+'</span><span>B &nbsp; '+esc(line(b))+'</span></div><table><thead><tr><th>'+T('Rule or reading','判据与读数')+'</th><th>A</th><th>B</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+esc(r[0])+'</td>'+cell(prior[i])+cell(r)+'</tr>').join('')+'</tbody></table><div class="ss-choices"><button data-op="pin">'+T('Pin B as A','将 B 固定为 A')+'</button><button data-op="reset">'+T('Restore','还原')+'</button><button data-op="export">'+T('Export sweep','导出记录')+'</button><button data-op="apply" class="solid">'+T('Apply B','应用 B')+'</button></div>'
   snapshot=list.map(x=>({design:x.d,rows:x.r}))
  }
  function center(){const [lo,hi]=s.vars[k];min=Math.max(lo,Math.min(b[k]-7,hi-15))}
  dlg.onclick=ev=>{
   ev.stopPropagation()
   const btn=ev.target.closest('button')
   if(!btn)return
   const {key,n,op}=btn.dataset
   if(key!=null){k=keys[+key];center()}
   if(n!=null)b[k]=+n
   if(op==='close')return dlg.close()
   if(op==='pin')a={...b}
   if(op==='prev')min=Math.max(s.vars[k][0],min-16)
   if(op==='next')min+=16
   if(op==='reset'){a=base;b={...base};center()}
   if(op==='apply'){
    dlg.close()
    if(task===z&&!locked&&!z.won&&s===z.spec&&!Outcome.same(b,z.values)){
     z.history.push({...z.values});z.values={...b};z.hint=0;z.error=false;z.compareNeeded=false;version++;paint(true)
    }
    return
   }
   if(op==='export'){
    const url=URL.createObjectURL(new Blob([JSON.stringify({activity:s.id,parameter:k,A:a,B:b,window:snapshot},null,2)],{type:'application/json'}))
    const link=document.createElement('a');link.href=url;link.download=s.id+'-sweep.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return
   }
   paintDesk()
   if(key!=null||n!=null)dlg.querySelector(key!=null?'[data-key="'+key+'"]':'[data-n="'+n+'"]')?.focus({preventScroll:true})
  }
  dlg.onclose=()=>dlg.remove()
  center();paintDesk();dlg.showModal()
 }
})
