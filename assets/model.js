/* Bounded integer controls and simultaneous linear constraints. */
(function(root){
  let tasks
  function configure(spec){tasks=spec.tasks||{}}
  function task(id){
    if(!tasks){
      if(root.CourseData)configure(root.CourseData.lesson)
      else if(typeof module!=='undefined'){
        const fs=require('node:fs'),path=require('node:path')
        configure(fs.existsSync(path.join(__dirname,'lesson.json'))?require('./lesson.json'):require('./tasks.json'))
      }
    }
    const t=tasks?.[id]
    if(!t||!t.controls?.length||!t.rules?.length)throw Error('Missing controls or constraints for '+id)
    return t
  }
  function controls(id){return task(id).controls}
  function values(id,key){return Object.fromEntries(controls(id).map(c=>[c.id,c[key]]))}
  function grade(inputs,id,state){
    const t=task(id)
    const valid=Object.keys(state).length===t.controls.length&&t.controls.every(c=>
      Object.hasOwn(state,c.id)&&Number.isSafeInteger(state[c.id])&&state[c.id]>=c.min&&state[c.id]<=c.max)
    if(!valid)return {ok:false,note:{en:'Outside the control range.',zh:'输入超出允许范围。'}}
    for(const rule of t.rules){
      const terms=Object.entries(rule.weights)
      if(!terms.length||!terms.every(([k,w])=>Object.hasOwn(state,k)&&Number.isFinite(w)))throw Error('Invalid weights in '+id)
      const actual=terms.reduce((v,[k,w])=>v+w*state[k],0)
      const limit=typeof rule.limit==='string'?inputs[rule.limit]:rule.limit
      if(!Number.isFinite(limit)||!Number.isFinite(actual)||!['<=','>=','='].includes(rule.op))throw Error('Invalid comparison in '+id)
      const ok=rule.op==='='?actual===limit:rule.op==='<='?actual<=limit:actual>=limit
      if(!ok)return {ok:false,actual,limit,note:rule.note||t.prompt}
    }
    return {ok:true,note:t.success}
  }
  const api={configure,controls,initial:id=>values(id,'start'),answer:id=>values(id,'answer'),grade}
  if(typeof module!=='undefined')module.exports=api
  else root.StudioModel=api
})(globalThis)
