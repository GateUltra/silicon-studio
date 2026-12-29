'use strict'
// Shared by the player, independent quiz and headless evaluator. Keep continuous
// coordinates for drawing. Fixed values cannot be supplied by a submitted answer.
const Outcome=(()=>{
 function full(s,v){
  const u={...s.fixed}
  for(const [k,r] of Object.entries(s.vars))u[k]=v[k]??r[2]
  return u
 }
 function rows(s,v){
  const state=full(s,v)
  const list=Director.measure?.(s,state)??Object.entries(s.target).map(([k,x])=>[k,state[k]+' / '+x,state[k]===x])
  return list.map(([name,value,pass,unit])=>[name,value,pass,unit].slice(0,unit?4:3))
 }
 const tests=r=>r.filter(m=>m[2]!==null)
 const pass=r=>tests(r).length>0&&tests(r).every(m=>m[2]===true)
 const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k])
 function reading(s,v,all=true){
  const r=rows(s,v),bad=tests(r).filter(x=>!x[2])
  const text=(all||!bad.length?r:bad.slice(0,1)).map(([k,n])=>k+' · '+n).join('    /    ')
  return Director.feedback?.(s,full(s,v),r,all)||text
 }
 function exemplar(s){
  const end=course.book[s.at+1]
  if(!end||end.model!==s.id)return null
  const result=Object.fromEntries(Object.entries(s.vars).map(([k,range])=>{
   const x=end.values?.[k]??range[2]
   return [k,Array.isArray(x)?x[1]:x]
  }))
  return pass(rows(s,result))?result:null
 }
 function diagram(s){
  const net=s.network||course.network
  return net?.nodes?.length&&net.nodes.length<=12?net:null
 }
 // Give one local direction with the actual measurement change. Never solve
 // for the student or infer a goal from the reference vector.
 function suggestion(s,v,previous=[]){
  const now=rows(s,v),count=r=>tests(r).filter(x=>!x[2]).length
  if(pass(now)&&!s.compare)return T('All checks met. Submit this design.','各项已达标，可以提交。')
  const options=[]
  for(const [key,[lo,hi]] of Object.entries(s.vars)) for(const step of [-1,1]){
   const n=v[key]+step
   if(n<lo||n>hi)continue
   const next={...v,[key]:n},after=rows(s,next)
   const diff=now.map(([label,value,ok],i)=>({label,value,ok,next:after[i]?.[1],fixed:ok===false&&after[i]?.[2]}))
     .filter(x=>x.value!==x.next&&x.next!=null).sort((a,b)=>Number(b.fixed)-Number(a.fixed)||Number(b.ok===false)-Number(a.ok===false))
   if(diff.length)options.push({key,n,diff,score:count(after)*10+Number(previous.some(t=>same(t.design,next)))*2-Number(!!diff[0].fixed)})
  }
  if(!options.length)return ''
  const {key,n,diff}=options.sort((a,b)=>a.score-b.score)[0]
  return T('Try ','试算 ')+key+' '+v[key]+' → '+n+'　'+diff.slice(0,2).map(m=>m.label+'  '+m.value+' → '+m.next).join('  /  ')
 }
 return {full,rows,tests,pass,same,reading,exemplar,diagram,suggestion}
})()
