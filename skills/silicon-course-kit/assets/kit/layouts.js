// Declarative, unitless drawings for recurring discrete design problems.
// All names, costs, limits and variable bindings come from the lesson.
const StudioLayouts=(()=>{
 function draw(s,v){
  const {kind,items,labels,limits,ceiling,units,cost}=s.diagram,keys=items
  const cells={},zones=[],tags=[]
  if(kind==='lanes'){
   const m=limits.length,dy=12/m,dx=20/keys.length
   for(const [j,n] of limits.entries()){
    const fill=keys.reduce((total,k,i)=>total+(Math.round(v[k])===j?units[i]:0),0)
    zones.push([0,j*dy+.13,24,dy-.26,'',fill>n?'#d575482e':'#79caab18'])
    tags.push([1.85,(j+.5)*dy-.2,'#'+j],[1.85,(j+.5)*dy+.63,fill+'/'+n])
   }
   for(const [i,k] of keys.entries()){
    const j=v[k],h=Math.min(dy-.85,1.05+.61*units[i])
    const text=(labels?.[i]||k)+' ×'+units[i]+(cost?' · '+cost[i][Math.round(j)]:'')
    cells[k]=[3.65+i*dx,(j+.5)*dy-h/2,dx-.3,h,text,i%5,k]
   }
  }else{
   const dx=24/keys.length
   for(const [i,k] of keys.entries()){
    const n=v[k],step=7.5/ceiling,center=(i+.5)*dx,x=i*dx+.3
    zones.push([x,.3,dx-.6,11.35,(labels?.[i]||k)+'   × '+Math.round(n)])
    const w=dx-2
    cells[k]=[center-w/2,9.4,w,1.55,k+' = '+Math.round(n),i%5,k]
    for(let j=0;j<ceiling;j++){
     const amount=Math.max(0,Math.min(1,n-j))
     const name=k+'.slot.'+j
     cells[name]=[center-w/2,8.95-step*(j+1),w,step-.23,amount>.45?(units?.[i]??'●'):'',amount>.45?i%5:'#224a43',k]
    }
   }
  }
  return {cells,zones,tags,edges:[]}
 }
 function drag(z,y,k){
  const d=z.spec.diagram
  setValue(z,k,d.kind==='lanes'?Math.floor(y*d.limits.length/12):(8.95-y)*d.ceiling/7.5)
  return true
 }
 return {draw,drag}
})()
