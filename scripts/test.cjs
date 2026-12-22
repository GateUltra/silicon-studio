const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]),get=f=>require(path.join(root,f))
const d=get('lesson.json'),M=get('model.js'),D=get('diagram.js')
const T=require('../assets/clock.js')
assert.equal(typeof D.draw,'function')
if(typeof D.validate==='function')D.validate(d)
if(typeof M.configure==='function')M.configure(d)
for(const id of Object.keys(d.tasks||{})){
 const a=M.initial(id),b=M.answer(id)
 assert(!M.grade(d.inputs,id,a).ok,'Already solved: '+id)
 assert(M.grade(d.inputs,id,b).ok,'Unsolvable reference: '+id)
 for(const spec of M.controls(id)){
   assert(spec.min<spec.max)
   for(const v of [a,b])assert(v[spec.id]>=spec.min&&v[spec.id]<=spec.max)
   for(const l of d.languages)assert(spec.label[l])
 }
}
const mock=(n)=>d.beats.map((b,i)=>({id:b.id,start:n*i,end:n*(i+1)}))
const timing=fs.existsSync(path.join(root,'timing.json'))?get('timing.json'):{a:mock(3),b:mock(5)}
for(const [lang,t] of Object.entries(timing)){
 assert.deepEqual(t.map(c=>c.id),d.beats.map(b=>b.id))
 for(const [i,c] of t.entries()){
   const time=c.start+.45*(c.end-c.start)
   assert.equal(T.at(t,time).index,i)
   assert.equal(T.crossing(d,t,c.start,c.end),d.beats[i].stop?i:-1)
   for(const u of Object.values(timing))assert(Math.abs(T.map(u,t,T.map(t,u,time))-time)<.00001)
 }
}
if(fs.existsSync(path.join(root,'frame.js'))){
 const {createCanvas}=require(require.resolve('@napi-rs/canvas',{paths:[process.cwd(),__dirname]}))
 const F=get('frame.js'),theme=get('theme.json'),ctx=createCanvas(1280,720).getContext('2d')
 for(const lang of Object.keys(timing)){
   for(const [index,beat] of d.beats.entries()){
     for(const cc of d.languages)for(const p of [0,.52,1])F.draw(ctx,{lesson:d,model:M,beat,index,lang,cc,p,theme},D)
   }
   for(const task of Object.keys(d.tasks||{})){
     for(const state of [M.initial(task),M.answer(task)]){
        const hit=F.draw(ctx,{lesson:d,model:M,beat:d.beats.at(-1),index:d.beats.length-1,lang,cc:null,p:1,theme,task,state},D)
        for(const a of hit||[])assert(a.x>=0&&a.x<=1280&&a.y>=0&&a.y<=720&&a.unit!==0&&Object.hasOwn(state,a.id))
     }
   }
 }
}
console.log('OK',d.id,d.beats.length,'beats',Object.keys(d.tasks||{}).length,'tasks',Object.keys(timing).length,'timelines')
