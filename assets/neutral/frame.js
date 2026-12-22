/* Replace this entire file to take control of composition. Coordinates are 1280 x 720. */
(function(root){
 const box={x:40,y:100,w:1200,h:480}
 function draw(c,f,diagram){
   const {lesson:d,lang,cc,theme:t,beat:b,index,p,task}=f
   const L=x=>x[lang]
   function line(x,y,s,size,color,weight=500,align='left',max=1200,font=t.font){
     c.font=weight+' '+size+'px '+font;c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y,max)
   }
   c.save()
   c.fillStyle=t.bg;c.fillRect(0,0,1280,720)
   c.fillStyle=t.surface;c.fillRect(box.x,box.y,box.w,box.h)
   c.fillStyle=t.accent;c.fillRect(40,33,5,41)
   line(62,64,d.label,23,t.accent,700,'left',185,t.mono)
   line(255,65,L(d.title),33,t.ink,600,'left',485)
   line(1155,63,task?L(d.tasks[task].title):L(b.heading),24,t.muted,500,'right',395)
   line(1236,64,task?'✦':String(index+1).padStart(2,'0'),24,t.accent,700,'right',56,t.mono)
   c.save();c.translate(box.x,box.y);c.beginPath();c.rect(0,0,box.w,box.h);c.clip()
   const hit=diagram.draw(c,f)||[]
   c.restore()
   const text=task?(f.feedback||L(d.tasks[task].prompt)):(cc&&b.line[cc])
   if(text){
     const label=task?(lang==='zh'?'动手试试':'YOUR TURN'):d.roles[b.role].label[cc]
     line(43,643,label,18,t.accent,700,'left',119)
     const tokens=/[\u3400-\u9FFF]/.test(text)?[...text]:text.split(/(?<=\s)/)
     let rows=[],size=29
     do{
       c.font='500 '+size+'px '+t.font;rows=['']
       for(const token of tokens){
         let i=rows.length-1
         if(c.measureText(rows[i]+token).width>1056 && !/^[。，、！？”]/.test(token))rows.push(token.trimStart())
         else rows[i]+=token
       }
       if(rows.length<=2)break
       size--
     }while(size>14)
     if(rows.length>2)throw Error('Caption too long for two lines: '+b.id)
     rows.forEach((s,i)=>line(179,rows.length===1?649:630+38*i,s.trim(),size,t.ink,500,'left',1059))
   }
   c.fillStyle=t.grid;c.fillRect(40,701,1200,3)
   c.fillStyle=t.accent;c.fillRect(40,701,1200*(index+p)/d.beats.length,3)
   c.restore()
   return hit.map(h=>({...h,x:h.x+box.x,y:h.y+box.y}))
 }
 const api={draw}
 if(typeof module!=='undefined')module.exports=api
 else root.StudioFrame=api
})(globalThis)
