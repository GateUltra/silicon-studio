/* Draw a lesson's authored geometry at any cue time without keeping playback state. */
(function(root){
  function draw(ctx,f){
    const {lesson,beat,task,lang,p,theme,state}=f
    const shapes=(task?lesson.tasks[task].art:null)||beat.art||[]
    if(!shapes.length)throw Error('Missing drawing instructions for '+(task||beat.id))
    const hits=[]
    const number=(v,def=0)=>{
      if(v==null)return def
      if(typeof v==='object')v=(v.offset??0)+(v.unit??1)*(state?.[v.control]??v.base??0)
      if(!Number.isFinite(v))throw Error('Invalid coordinate in '+beat.id)
      return v
    }
    for(const shape of shapes){
      const a=shape.start??0,b=shape.end??1
      if(p<a)continue
      const t=b<=a?1:Math.min(1,(p-a)/(b-a)),k=t*t*(3-2*t)
      const field=(name,def=0)=>{
        const end=number(shape[name],def),start=number(shape.from?.[name],end)
        return start+(end-start)*k
      }
      const x=field('x'),y=field('y'),w=field('w'),h=field('h')
      const color=theme[shape.color]||theme.ink
      ctx.save()
      ctx.globalAlpha=Math.min(1,Math.max(0,field('opacity',1)))
      ctx.fillStyle=color
      ctx.strokeStyle=color
      ctx.lineWidth=field('stroke',3)
      ctx.lineCap='round'
      if(shape.type==='text'){
        const s=typeof shape.text==='string'?shape.text:shape.text[lang]
        ctx.textAlign=shape.align||'left'
        ctx.font='600 '+field('size',28)+'px '+theme.font
        ctx.fillText(s,x,y,w||1200)
      }else if(shape.type==='rect'){
        if(shape.outline)ctx.strokeRect(x,y,w,h)
        else ctx.fillRect(x,y,w,h)
      }else if(shape.type==='circle'){
        ctx.beginPath();ctx.arc(x,y,field('radius',5),0,Math.PI*2)
        if(shape.outline)ctx.stroke()
        else ctx.fill()
      }else if(shape.type==='line'){
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(field('x2'),field('y2'));ctx.stroke()
      }else throw Error('Invalid shape in '+beat.id)
      if(task&&shape.handle){
        const axis=shape.handle,anchor=shape[axis]
        if(!['x','y'].includes(axis)||!anchor?.control||anchor.unit===0)throw Error('Invalid handle for '+task)
        hits.push({id:anchor.control,axis,x,y,unit:anchor.unit??1})
      }
      ctx.restore()
    }
    return hits
  }
  function validate(lesson){
    for(const beat of lesson.beats){
      if(!Array.isArray(beat.art)||!beat.art.length)throw Error('Author beat.art or supply a custom diagram.js for '+beat.id)
    }
    for(const name of Object.keys(lesson.tasks||{})){
      if(!lesson.tasks[name].art?.length)throw Error('Missing task.art for '+name)
    }
  }
  const api={draw,validate}
  if(typeof module!=='undefined')module.exports=api
  else root.StudioDiagram=api
})(globalThis)
