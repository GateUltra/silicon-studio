
// The model provides geometry in a 24 × 12 design window. The same geometry
// drives the print frames, animation, evidence, drag surface and quiz.
const Director=(()=>{
 const X=x=>48+21*x,Y=y=>57+21*y
 const grid=([x,y])=>[(x-48)/21,(y-57)/21]
 const authorScene=(s,v)=>s.diagram?StudioLayouts.draw(s,v):Model.scene(s,v)
 const marksBySpec=new WeakMap()
 function staticInputs(s){
  if(marksBySpec.has(s))return marksBySpec.get(s)
  const result=new Set()
  if(course.edition>=4&&!s.diagram&&s.indicators!==false){
   const start=Outcome.full(s,{}),scene=v=>JSON.stringify(Model.scene(s,v)),base=scene(start)
   for(const [k,[lo,hi]] of Object.entries(s.vars)){
    if(hi>lo&&[lo,hi,Math.floor((lo+hi)/2)].every(x=>scene({...start,[k]:x})===base))result.add(k)
   }
  }
  marksBySpec.set(s,result);return result
 }
 function draw(f,I){
  if(Model.draw)return Model.draw(f,I)
  const {spec:s,values:v,frame,task:z,rows,p}=f
  const {die,box,dot,line,label,grip,plate,gold,mint,slate,paper,ink,pine,amber,brick}=I
  const state=authorScene(s,v),lens=z?'bench':frame?.lens||'bench',time=ease(p),a=state.cells
  const net=state.edges||s.network?.edges||course.network?.edges||[]
  const points={},bounds=[],zones=state.zones||[],steel='#365f75'
  let h=die(22,22,557,321,22),under='',above='',items='',routes='',marks=''
  const col=['#1a7968',steel,'#996029','#813f38','#33534f']
  const legend=(x,y,text,c=mint)=>label(x,y,text,13,c,'start')
  h+=legend(45,46,state.label||course.code+'   /   '+txt(s.title),gold)
  for(let i=0;i<=24;i++)h+=line(X(i),Y(12)+9,X(i),Y(12)+(i%4?12:16),'#8acdb7',1)
  for(const [x,y,w,d,name,c] of zones){
   under+=box(X(x),Y(y),21*w,21*d,c||'#8cccb718','#99dcc26b',6,1)
   if(name)under+=legend(X(x)+7,Y(y)+16,name)
  }
  for(const [key,[x,y,w,t,name,tint,input]] of Object.entries(a)){
   const left=X(x),top=Y(y),width=w*21,height=t*21,cx=left+width/2,cy=top+height/2
   if(![left,top,width,height].every(Number.isFinite)||width<1||height<1||x<-.1||x+w>24.1||y<-.1||y+t>12.1)throw Error(s.id+' cell '+key+' is outside 24 × 12')
   const k=input??key,active=z&&Object.hasOwn(s.vars,k),focus=frame?.focus===key&&!z
   points[key]=[cx,cy];bounds.push([left-1,top-1,width+2,height+2])
   const color=typeof tint==='string'?tint:col[tint||0]
   let body=box(left+1,top+4,width,height,'#062622','#052621',6)+box(left,top,width,height,color,active?gold:'#bbdcc9',6,active?2.5:1.3)
   if(width>=33&&height>=24){
    for(let i=8;i<width-4;i+=10)body+=line(left+i,top+1,left+i+3,top+1,'#e6ba6d',2.2)
    body+=line(left+5,top+height-5,left+width-5,top+height-5,'#ffffff39',1.2)
   }
   const text=String(name??key)
   const dial=staticInputs(s).has(k)&&height>=49&&width>=52
   if(text)body+=label(cx,cy+(dial?-5:5),text,Math.min(17,height*.62,(width-5)/(text.replace(/[^\x00-\x7f]/g,'__').length*.66)),paper)
   if(dial){
    const [lo,hi]=s.vars[k],num=bound(v[k],lo,hi),max=Math.min(hi-lo,Math.floor((width-8)/9),12)
    const span=(width-10)/max,lit=(num-lo)/(hi-lo)*max
    let fill=label(cx,cy+10,k+' = '+Math.round(num),Math.min(12,(width-8)/((k.length+6)*.63)),paper)
    for(let j=0;j<max;j++){
     const x=left+6+span*j,y=top+height-10
     fill+=box(x,y,span-2,6,'#072f2b','none',1.5)
     const length=(span-2)*bound(lit-j)
     if(length>.05)fill+=box(x,y,length,6,gold,'none',1.5)
    }
    body+='<g data-indicator="'+esc(k)+'">'+fill+'</g>'
   }
   if(focus||(!z&&Array.isArray(frame?.values?.[k])))body+=box(left-5,top-5,width+10,height+10,'none',gold,9,1.8+Math.sin(p*6)*.7)
   items+='<g data-cell="'+esc(key)+'">'+(active?grip(k,body):body)+'</g>'
  }
  const collision=(x,y,r)=>bounds.some(([a,b,w,h])=>x+r>a&&y+11>b&&x-r<a+w&&y-11<b+h)
  net.forEach(([a,b,w,hot],i)=>{
   if(!points[a]||!points[b])throw Error('Missing edge endpoint '+a+' / '+b)
   const [x,y]=points[a],[u,t]=points[b],lit=hot??(state.hot||[]).includes(i)
   const color=lit?'#ffbc57':'#8fcec3',stroke=lit?3.5:2
   const lift=Math.abs(x-u)>150&&Math.abs(y-t)<37?(y>179?-1:1)*Math.min(174,80+Math.abs(u-x)*.28):0
   const bend=(y+t)*.5+lift
   const loc=q=>[x+q*(u-x),y+(t-y)*q+2*lift*q*(1-q)]
   const d='M'+x+' '+y+' Q'+((x+u)/2)+' '+bend+' '+u+' '+t
   routes+='<g data-edge="'+i+'"><path d="'+d+'" stroke="#0e2d2b" stroke-width="'+(stroke+3)+'" fill="none"/><path d="'+d+'" stroke="'+color+'" stroke-width="'+stroke+'" fill="none"/></g>'
   if(!z&&lens==='trace'){
    // A pulse traverses a path in edge order. Each receiving cell lights on arrival.
    const t=p*net.length-i
    if(t>0&&t<1.3){
     const edgeBounds=bounds[Object.keys(points).indexOf(String(b))]
     const [rx,ry,rw,rh]=edgeBounds
     items+=box(rx-3,ry-3,rw+6,rh+6,'none',gold,8,1+2*Math.sin(Math.PI*t/1.3))
     for(let j=6;j>=0;j--){
      const q=t-j*.035
      if(q<0||q>1)continue
      const [xx,yy]=loc(q)
      marks+=dot(xx,yy,6-j*.6,j?'#ffcf648f':'#fffcdb',j?'none':gold,1.5)
     }
    }
   }else if(!z&&lit&&lens==='live'&&Object.values(frame.values||{}).some(Array.isArray)){
    const progress=(p*1.65+i*.217)%1
    for(let j=4;j>=0;j--){const [xx,yy]=loc((progress-j*.018+1)%1);routes+=dot(xx,yy,4.4-j*.7,j?color:'#fffce2')}
   }
   if(w!=null&&w!==''){
    const rad=Math.max(11,String(w).length*5.8+4)
    let point
    for(const q of [.5,.36,.64,.27,.73,.2,.8]){
     const [x,y]=loc(q)
     if(!collision(x,y,rad)){point=[x,y];break}
    }
    const [cx,cy]=point||loc(.5);let xx=cx,yy=cy
    if(!point){
     for(const dy of [-27,27,-55,55,-78,78])if(cy+dy>=67&&cy+dy<=304&&!collision(cx,cy+dy,rad)){yy+=dy;break}
     above+=line(cx,cy,xx,yy,color,1.3)
    }
    bounds.push([xx-rad,yy-11,rad*2,22])
    above+=box(xx-rad,yy-11,rad*2,22,lit?'#ffe4a5':'#d4eee3',ink,11,1.3)+label(xx,yy+5,w,14,ink)
   }
  })
  for(const [x1,y1,x2,y2,value] of state.rulers||[])marks+=I.ruler(X(x1),Y(y1),X(x2),Y(y2),value,gold)
  for(const [x,y,name] of state.tags||[]){
   const half=String(name).replace(/[^\x00-\x7F]/g,'__').length*4.7
   const column=Object.values(a).find(([left,top,w,h])=>left===x&&y>=top+h&&y<=top+h+2)
   marks+=label(bound(X(x+(column?column[2]/2:0)),37+half,564-half),Y(y),name,15,paper)
  }
  for(const [k,x,y] of state.knobs||[])marks+=grip(k,dot(X(x),Y(y),14,gold,ink,2)+dot(X(x),Y(y),5,pine))
  let scene=under+routes+items+above+marks
  const focus=points[frame?.focus]||Object.values(points)[0]
  if(!z&&lens==='probe'&&focus){
   const [x,y]=focus,scale=1+.12*Math.sin(Math.PI*time)
   const id=frame?.focus
   if(id&&!points[id])throw Error('probe:'+id+' is not present in '+s.id)
   const boundsID=Object.values(points).indexOf(focus)
   const [left,top,width,height]=bounds[boundsID]
   const grow=5+(scale-1)*40
   scene+=box(left-grow,top-grow,width+grow*2,height+grow*2,'#ffe2961b','#ffe298',10,2.6)
   scene+=line(left,top+height*time,left+width,top+height*time,'#fcf6bf93',3)
   const r=4+6*Math.sin(Math.PI*time)
   scene+=dot(left-grow,top-grow,r,gold,ink,1)
  }
  if(!z&&lens==='scan'){
   const at=X(24*time);scene+=box(at-12,55,24,252,'#c2ffda25')+line(at,56,at,308,'#ffda7e',2.4)
  }
  if(!z&&typeof StudioCinema!=='undefined')scene=StudioCinema.expose(f,points,bounds,scene)
  h+=scene
  // A constrained, editable register on sparse paths. No semantic guess about
  // units or direction, and no overlay on authored tags or crowded geometry.
  const controls=Object.keys(s.vars)
  if(!zones.length&&!state.knobs&&!state.rulers&&controls.length<=6&&bounds.every(([x,y,w,h])=>y+h<241)&&(state.tags||[]).every(t=>t[1]<8.5)){
   const width=500/controls.length
   for(const [i,k] of controls.entries()){
    const [lo,hi,base]=s.vars[k],n=Math.round(v[k]),x=50+width*i,changed=base!==n
    const c=changed?'#ffd47d':'#c5e6d7',w=width-6
    if(z)h+='<g data-grip="'+esc(k)+'" data-rail="'+(x+9)+','+(w-17)+'" style="cursor:ew-resize">'
    h+=box(x,252,w,51,'#071e22a8','#6a9c8859',7,1)
    h+=label(x+9,273,k,13,c,'start')+label(x+w-9,273,changed?base+' → '+n:n,13,paper,'end')
    const stops=Math.min(hi-lo+1,17),span=(w-17)/(stops-1),at=Math.round((n-lo)*(stops-1)/(hi-lo))
    h+=line(x+9,289,x+w-8,289,'#48766a',2)
    for(let j=0;j<stops;j++)h+=dot(x+9+j*span,289,j===at?5:2.2,j===at?gold:'#72a99c')
    if(z)h+='</g>'
   }
  }
  if(lens==='compare'){
   const base=Outcome.rows(s,{...Object.fromEntries(Object.entries(s.vars).map(([k,r])=>[k,r[2]])),...frame.base})
   const n=rows.length,dy=240/n
   h+=box(602,23,273,317,'#fffdf4','#adc7b5',12)+label(627,53,T('BEFORE   /   NOW','改动前    /    当前'),14,slate,'start')
   for(const [i,[k,m,ok]] of rows.entries()){
    const y=68+dy*i
    h+=line(618,y,858,y,'#dbe7d9',1)+label(624,y+22,k,15,ink,'start','sans')+label(624,y+49,base[i]?.[1]??'–',16,slate,'start')+label(725,y+49,'→',19,amber)+label(853,y+49,m,18,ok===false?brick:pine,'end')
   }
  }else h+=I.gauge(602,23,273,317,rows)
  return h
 }
 function drag(z,point,d){
  if(d.rail){
   const [left,width]=d.rail.split(',').map(Number),[lo,hi]=z.spec.vars[d.grip]
   setValue(z,d.grip,lo+(hi-lo)*(point[0]-left)/width);return true
  }
  const [x,y]=grid(point)
  if(z.spec.diagram)return StudioLayouts.drag(z,y,d.grip)
  if(Model.drag)return Model.drag(z,x,y,d.grip,d)
  const k=d.grip,[lo,hi]=z.spec.vars[k]
  setValue(z,k,lo+(hi-lo)*(z.spec.axis==='y'?y/12:x/24));return true
 }
 return {...Model,draw,drag,grid,scene:authorScene,inspectGeometry:!Model.draw}
})()
