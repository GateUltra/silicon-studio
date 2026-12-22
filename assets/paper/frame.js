/* Light composition for print and classroom projection. */
(function(root){
 function draw(c,f,diagram){
   const {lesson:d,beat:b,index,task,lang,theme:t,cc}=f
   const L=x=>x[lang]
   c.save();c.fillStyle=t.bg;c.fillRect(0,0,1280,720)
   c.textAlign='left';c.fillStyle=t.ink
   c.font='bold 37px Georgia, '+t.font
   c.fillText(task?L(d.tasks[task].title):L(b.heading),44,63,760)
   c.font='600 20px '+t.mono;c.textAlign='right'
   c.fillText(d.label+'     '+(index+1)+' / '+d.beats.length,1230,59,405)
   c.fillRect(42,87,1196,2)
   c.save();c.translate(40,95);c.textAlign='left'
   const hit=diagram.draw(c,f)||[]
   c.restore()
   c.fillStyle=t.first;c.fillRect(42,600,7,76)
   c.fillStyle=t.ink;c.font='500 27px '+t.font;c.textAlign='left'
   const text=task?f.feedback||L(d.tasks[task].prompt):cc?b.line[cc]:''
   const words=text.includes(' ')&&!/[\u3400-\u9fff]/.test(text)?text.split(/(?<=\s)/):[...text]
   let split=0
   if(c.measureText(text).width>1130){
     split=Math.ceil(words.length/2)
     while(split<words.length&&/^[.，。？]/.test(words[split]))split++
   }
   if(split)c.fillText(words.slice(0,split).join(''),78,629,1130)
   c.fillText(words.slice(split).join(''),78,split?667:645,1130)
   c.restore()
   return hit.map(h=>({...h,x:h.x+40,y:h.y+95}))
 }
 const api={draw}
 if(typeof module!=='undefined')module.exports=api
 else root.StudioFrame=api
})(globalThis)
