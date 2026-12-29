// Run only trusted source. The independent evaluator receives unmodified controls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=path.resolve(process.argv[2]),read=f=>fs.readFileSync(path.join(src,f),'utf8').replace(/^\uFEFF/,'')
const d=JSON.parse(read('course.json')),bank=JSON.parse(read('quiz.json')),oracle=require(path.join(src,'oracle.cjs'))
const api=fs.readFileSync(path.resolve(__dirname,'../assets/player/outcome.js'),'utf8')
const {director,O}=Function('T','txt','course','bound',read('lesson.js')+'\n'+api+'\nreturn {director:Director,O:Outcome}')((en,zh)=>en,t=>t[0],d,(x,l=0,h=1)=>Math.max(l,Math.min(x,h)))
const stats={course:d.id,activities:{},total:0,quiz:0,issues:[]},specs=new Map(),fingerprints=new Map()
const initial=s=>Object.fromEntries(Object.entries(s.vars).map(([k,t])=>[k,t[2]]))
const problem=msg=>stats.issues.push(msg)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function assess(s,v){
 const r=O.rows(s,v)
 assert.ok(O.tests(r).length&&r.every(([k,x,ok])=>String(k).trim()&&x!=null&&!/NaN|undefined|Infinity/.test(x)&&(typeof ok==='boolean'||ok===null)),s.id+' use [measurement, value, boolean] or null for display only')
 return r
}
for(const s of [...d.gates,...d.practice,...d.levels,...(d.extensions||[])]){
 specs.set(s.id,s)
 const vars=Object.entries(s.vars).sort(([a],[b])=>a.localeCompare(b)),n=vars.reduce((t,[k,[lo,hi]])=>t*(hi-lo+1),1)
 const data=stats.activities[s.id]={size:n,exhaustive:n<=100000,checked:0,accepted:0,examples:[],minChanges:null,nearMisses:0}
 const start=initial(s),checks=new Set(),truth=require('node:crypto').createHash('sha256')
 if(O.pass(assess(s,start)))problem(s.id+' starts solved')
 // Inspect the authored drawing separately from any automatic control indicators.
 if(d.edition>=4&&director.scene&&director.inspectGeometry){
  const geometry=v=>director.scene(s,O.full(s,v))
  const original=geometry(start),blank=JSON.stringify(original)
  const cellMap=x=>JSON.stringify(Object.fromEntries(Object.entries(x.cells).map(([k,r])=>[k,r.slice(0,4)])))
  const shapes=cellMap(original),coords=new Set(),repeated=[]
  for(const [k,r] of Object.entries(original.cells)){
   const xy=r.slice(0,4).join(',')
   if(coords.has(xy))repeated.push(k)
   coords.add(xy)
  }
  const still=[],fixed=[]
  for(const [k,[lo,hi,base]] of vars){
   const probes=[...new Set([lo,hi,Math.floor((lo+hi)/2)])].filter(x=>x!==base).map(x=>geometry({...start,[k]:x}))
   if(probes.length&&probes.every(item=>JSON.stringify(item)===blank))still.push(k)
   if(probes.length&&probes.every(item=>cellMap(item)===shapes))fixed.push(k)
  }
  data.drawing={still,fixed,repeated}
 }
 function check(v){
  const r=assess(s,v),actual=O.pass(r),want=oracle.expected(s.id,{...v})
  assert.equal(typeof want,'boolean',s.id+' oracle.expected(id,v) must return a boolean')
  assert.equal(actual,want,'Mismatch '+s.id+' '+JSON.stringify(v))
  data.checked++;stats.total++
  const failed=O.tests(r).filter(m=>!m[2])
  if(failed.length===1)data.nearMisses++
  for(const [k] of failed)checks.add(k)
  truth.update(actual?'1':'0')
  if(actual){
   const distance=vars.filter(([k])=>start[k]!==v[k]).length
   data.accepted++
   if(data.minChanges===null||distance<data.minChanges){data.minChanges=distance;data.closest=v}
   if(vars.length>1&&new Set(Object.values(v)).size===1)data.uniformPass=true
   if(data.examples.length<3)data.examples.push(v)
  }else if(failed.length===1&&!data.trap)data.trap=v
 }
 if(data.exhaustive){
  const walk=(i,v)=>{
   if(i===vars.length)return check(v)
   const [k,[lo,hi]]=vars[i]
   for(let x=lo;x<=hi;x++)walk(i+1,{...v,[k]:x})
  }
  walk(0,{})
 }else{
  assert.ok(oracle.samples,'Large space requires independent samples')
  const seen=new Set()
  for(const candidate of [start,...oracle.samples(s.id)]){
   const v=Object.fromEntries(vars.map(([k,[a,b]])=>{
    assert.ok(Number.isInteger(candidate[k])&&candidate[k]>=a&&candidate[k]<=b,'Invalid sample '+s.id+' '+k)
    return [k,candidate[k]]
   }))
   if(!seen.has(JSON.stringify(v))){seen.add(JSON.stringify(v));check(v)}
  }
 }
 assert.ok(data.accepted&&data.accepted<data.checked,s.id+' lacks positive or negative cases')
 if(s.compareValid&&data.accepted<2)problem(s.id+' needs TWO passing designs, or explicitly compareValid:false for a failed vs passed trial')
 data.activeChecks=[...checks]
 if(data.exhaustive){
  const signature=JSON.stringify([vars,s.fixed||{},truth.digest('hex')])
  if((d.levels.slice(1).includes(s)||d.edition>=3&&d.practice.includes(s))&&fingerprints.has(signature))problem(s.id+' duplicates '+fingerprints.get(signature)+' (initial, bounds and full acceptance set). Change the decision or constraints.')
  fingerprints.set(signature,s.id)
 }
 if(d.levels[2]===s||d.levels[2].follow===s.id){
  if(checks.size<2||!data.nearMisses)problem(s.id+' needs conflicting checks and at least one near miss')
  if((n<=64&&vars.every(([,r])=>r[1]-r[0]===1)||d.edition>=3&&vars.length>1)&&data.minChanges<=1)problem(s.id+' solved by changing one control. Add a real constraint or redesign the start.')
  for(const b of d.book.filter(b=>b.model===s.id)){
   const v={...start};for(const k in v){let x=b.values?.[k];if(x!=null)v[k]=Array.isArray(x)?x[1]:x}
   if(O.pass(assess(s,v)))problem(s.id+' is solved on screen before the lab. Teach with a separate case.');
  }
 }
}
if(d.edition>=3)for(const s of d.gates){
 const after=d.book[s.at+1],start=initial(s)
 if(after?.model!==s.id||!O.exemplar(s))problem(s.id+' needs a correct worked solution on the very next shot, using the same activity')
 const stop=d.book[s.at]
 for(const [k,value] of Object.entries(stop.values||{}))if(value!==start[k])problem(s.id+' stop must show its actual initial values')
}
assert.equal(bank.length,oracle.key.length)
for(const [i,q] of bank.entries()){
 if(q.type==='operate'){
  const s=specs.get(q.answer.model)
  assert.ok(O.pass(assess(s,q.answer.solution))&&oracle.expected(s.id,oracle.key[i])&&O.pass(assess(s,oracle.key[i])),q.id)
 }else assert.deepEqual(q.answer,oracle.key[i],q.id)
 stats.quiz++
}
oracle.verify?.(director)
console.log(JSON.stringify(stats,null,2))
if(stats.issues.length&&!process.argv.includes('--report')){console.error(stats.issues.join('\n'));process.exitCode=1}
