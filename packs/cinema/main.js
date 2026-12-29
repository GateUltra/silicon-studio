/* Optics. Camera and lab calibration read only the active geometry, no answers. */
const StudioCinema=(()=>{
 const limit=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
 function expose(f,points,bounds,scene){
  const {p,frame}=f,motion=course.studio.motion
  if(!frame||motion==='quiet'||matchMedia('(prefers-reduced-motion: reduce)').matches)return scene
  let key=frame.focus||Object.keys(frame.values||{}).find(k=>Array.isArray(frame.values[k])&&points[k])
  const n=Object.keys(points).indexOf(key),coords=bounds[n]
  const inspect=coords&&['probe','live','trace'].includes(frame.lens),scan=frame.lens==='scan'
  if(!inspect&&!scan)return scene
  const [x,y,w,h]=coords||[45,55,508,252],u=Math.sin(Math.PI*limit(p)),cx=x+w/2,cy=y+h/2
  let g='',ink=motion==='atlas'?'#93f8ee':'#ffdb89',r=7+6*u
  if(inspect){
   for(const i of [-1,1])for(const j of [-1,1]){
    const l=cx+i*(w/2+r),t=cy+j*(h/2+r)
    g+='<path d="M'+(l-i*10)+' '+t+'H'+l+'v'+(-j*10)+'" fill="none" stroke="'+ink+'" stroke-width="2.2"/>'
   }
   const c=limit(cx,44,555)
   g+='<path d="M'+(c-6)+' 332h12l-6 -9z" fill="'+ink+'"/>'
   if(motion==='atlas')g+='<path d="M40 '+cy+'H'+x+' M'+cx+' 54V'+y+'" stroke="'+ink+'" opacity=".64" stroke-dasharray="2 5"/>'
  }
  if(scan){
   const t=48+504*p*p*(3-2*p)
   for(let j=0;j<18;j++)g+='<circle cx="'+(t+Math.sin(j*3+p*8)*5)+'" cy="'+(61+14*j)+'" r="'+(1+j%3*.35)+'" fill="#fffcdf"/>'
  }
  // Close framing at mid-beat, settle back to the exact design before any stop.
  const amp=inspect&&frame.lens==='probe'?u*u*(motion==='atlas'?.24:.14):0
  return '<g data-scope="'+motion+'"><svg x="27" y="50" width="547" height="288" viewBox="27 50 547 288" overflow="hidden"><g transform="translate('+(-cx*amp)+' '+(-cy*amp)+') scale('+(1+amp)+')">'+scene+'<g opacity="'+u+'" pointer-events="none">'+g+'</g></g></svg></g>'
 }
 function takeover(canvas,t,stage){
  if(course.studio.motion==='quiet'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const final=stage==='expert',span=final?2.8:2.3
  if(t>=span)return
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,r=Math.min(w,h),u=t/span
  const spec=course.levels[final?2:0],values=initial(spec),rows=Outcome.rows(spec,values)
  c.save();c.resetTransform();c.translate(w/2,h*.5)
  c.globalAlpha=Math.sin(Math.PI*u)**.75
  const color=final?'#ffce70':'#96f9d8'
  for(let j=0;j<3;j++){
   c.save();c.rotate((j%2?1:-1)*u*(2+j))
   const radius=r*(.10+j*.093+.58*(1-u)**3)
   c.strokeStyle=j===1?'#fff8cf':color;c.lineWidth=r*(j===1?.002:.004)
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3;c.beginPath();c.arc(0,0,radius,a,a+.68);c.stroke()
   }
   if(j===2)for(let i=0;i<96;i++){c.rotate(Math.PI/48);c.fillStyle=color;c.fillRect(radius,0,(i%4?4:12)*r/420,r/410)}
   c.restore()
  }
  c.fillStyle='#062c2dd9';const bx=r*.42,scale=Math.max(10,r*.027)
  c.font='bold '+scale+'px mono';c.textAlign='center';c.textBaseline='middle'
  const legend=Object.entries(values).map(([k,v])=>k+' '+v).join('   ')
  c.fillRect(-bx,-2*scale,2*bx,4*scale)
  c.fillStyle=color;c.fillText(spec.id.toUpperCase()+'    /    '+Outcome.tests(rows).length+T(' CHECKS',' 项约束'),0,-.8*scale,bx*1.9)
  c.fillStyle='#fff9dc';c.fillText(legend,0,.8*scale,bx*1.9)
  c.restore()
 }
 return {expose,takeover}
})()
