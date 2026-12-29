// Independent discrete oracle for the horizontal pair rule, not an industrial DRC.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [file,model]=process.argv.slice(2)
if(!file||!model)throw Error('node spacing-audit.cjs geometry.json model.cjs')
const {fixed,size,x,y,minimum}=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const {check}=require(path.resolve(model)),nums=[...Object.values(fixed).flat(),...size,...x,...y,minimum]
assert.ok(nums.every(n=>Number.isInteger(n)&&Math.abs(n)<10000)&&size.every(n=>n>0)&&x[1]>=x[0]&&y[1]>=y[0]&&(x[1]-x[0]+1)*(y[1]-y[0]+1)<=100000)
function cells(start,end){assert.ok(end>start);return Array.from({length:end-start},(_,i)=>start+i)}
function gap([a,b,c,d],[e,f,g,h]){
 if(!cells(b,d).some(i=>i>=f&&i<h))return null
 const [l,r]=a<=e?[[a,c],[e,g]]:[[e,g],[a,c]]
 return r[0]===l[1]?0:r[0]>l[1]?cells(l[1],r[0]).length:-cells(r[0],l[1]).length
}
let count=0,bad=[]
for(const i of cells(x[0],x[1]+1))for(const j of cells(y[0],y[1]+1)){
 const expected=Object.fromEntries(Object.entries(fixed).map(([k,r])=>[k,gap(r,[i,j,i+size[0],j+size[1]])]))
 expected.pass=Object.values(expected).every(g=>g===null||g>=minimum)
 const actual=check(i,j)
 count++
 if(Object.keys(expected).some(k=>actual[k]!==expected[k]))bad.push({i,j,actual,expected})
}
console.log(JSON.stringify({count,wrong:bad.length,first:bad.slice(0,3)},null,2))
if(bad.length||!count)process.exitCode=1
