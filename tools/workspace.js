'use strict'
const $=id=>document.getElementById(id)
const {packs,people={}}=window.CATALOG
const picked=new Set(packs.map(p=>p.id))
let tier='studio',pair=null,seat=0,actor=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,elapsed=0,last=0
const house=['noyce','dummer']
const stock=[{name:['Evan Lin','林工'],row:0},{name:['Ada Zhou','周工'],row:1}]
function bust(el,p,q=0){
 const single=p.files?.length>1
 el.style.backgroundImage='url('+(p.files?'packs/scientists/art/'+(single?p.files[q]:p.files[0]):'skills/silicon-course-kit/assets/kit/mentors.png')+')'
 el.style.backgroundSize=single?'contain':'400% 200%'
 el.style.backgroundPosition=single?'center bottom':(q*100/3)+'% '+(p.row*100)+'%'
 el.style.transform=!single&&p.files&&p.mirror?.[q]!==false?'scaleX(-1)':''
}
const config=()=>{
 const c={edition:tier,packs:packs.map(p=>p.id).filter(k=>picked.has(k))}
 if(picked.has('scientists')&&pair)c.team=pair
 if(picked.has('themes'))c.theme=$('theme').value
 if(picked.has('cinema'))c.motion=$('motion').value
 return JSON.stringify(c,null,2)+'\n'
}
$('packs').innerHTML=packs.map(p=>'<label class="pack"><div><b>'+p.zh+'</b><small>'+p.title.toUpperCase()+'</small><span>'+p.description+'</span></div><input type="checkbox" value="'+p.id+'" aria-label="'+p.zh+'" checked></label>').join('')
for(const [key,p] of Object.entries(people)){
 const b=document.createElement('button')
 b.className='portrait';b.dataset.key=key;b.innerHTML='<i></i><b>'+p.name[1].split('·').at(-1)+'</b><small>'+p.name[0]+'</small><em></em>'
 b.title=p.history[1];bust(b.firstElementChild,p)
 b.onclick=()=>{
  pair=pair||[...house];if(key===pair[1-seat])pair.reverse()
  else pair[seat]=key
  picked.add('scientists');if(tier==='lite')tier='studio'
  actor=seat;seat=1-seat;update()
 }
 $('gallery').append(b)
}
function setTier(t){
 tier=t;picked.clear();if(t!=='lite')packs.forEach(p=>picked.add(p.id))
 $('theme').value=t==='signature'?'nocturne':'atelier'
 $('motion').value=t==='signature'?'atlas':'optics'
 update()
}
$('tier').onclick=e=>{if(e.target.dataset.tier)setTier(e.target.dataset.tier)}
$('packs').onchange=e=>{if(e.target.checked)picked.add(e.target.value);else picked.delete(e.target.value)
 if(!picked.size)tier='lite'
 else if(tier==='lite')tier='studio'
 update()}
$('theme').onchange=$('motion').onchange=update
$('host').onclick=()=>{actor=seat=0;update()}
$('guest').onclick=()=>{actor=seat=1;update()}
$('auto').onclick=()=>{pair=null;seat=actor=0;update()}
$('swap').onclick=()=>{actor=1-actor;update()}
$('pause').onclick=()=>{playing=!playing;update()}
$('restart').onclick=()=>{elapsed=0;$('tune').value=0;actor=0;update()}
$('tune').oninput=()=>{if(+$('tune').value===4)actor=1;update()}
const nodes=[[85,159,44,'CLK'],[229,159,35,'M'],[414,94,75,'A'],[414,224,75,'B'],[578,94,39,'QA'],[578,224,39,'QB']]
function update(){
 const a=Number($('tune').value),skew=Math.abs(a-4),valid=skew===0,chosen=pair||house,custom=picked.has('scientists')
 document.querySelector('.screen').dataset.theme=picked.has('themes')?$('theme').value:'atelier'
 $('theme').disabled=!picked.has('themes');$('motion').disabled=!picked.has('cinema')
 document.querySelectorAll('.seg button').forEach(b=>b.setAttribute('aria-pressed',tier===b.dataset.tier))
 document.querySelectorAll('.pack input').forEach(n=>n.checked=picked.has(n.value))
 const b=packs.reduce((r,p)=>r+(picked.has(p.id)?p.bytes:0),0)
 $('amount').textContent=picked.size+' / '+packs.length+'   ·   '+(b>1e6?(b/1e6).toFixed(2)+' MB':(b/1e3).toFixed(1)+' KB')
 $('explain').textContent=!b?'独立 Skill 保留双导师、五轨、三关和题库。':'此处统计已选资料。成品只带本课素材。试听与出片在本地构建后可用。'
 const person=custom?people[chosen[actor]]:stock[actor]
 $('name').textContent=person.name[1]+'　/　'+(actor?'设计复核':'建模导师')
 bust($('guide'),person,valid?3:a>4?2:a>0?1:0)
 $('advice').textContent=valid?'两路都是 12 ps。交换到达顺序，偏斜的大小会变吗？':a>4?'A 已经比 B 晚到 '+skew+' ps。把刚才多加的部分退回来。':actor?'B 固定在 12 ps。拖动滑块，看看差值什么时候归零。':'A 比 B 早到 '+skew+' ps。试着给 A 路加一点延时。'
 $('current').className=valid?'good':''
 $('current').textContent='偏斜 '+skew+' ps'
 $('steps').textContent='+ '+a+' ps'
 $('pause').textContent=playing?'Ⅱ 暂停':'▷ 播放'
 $('voices').textContent=picked.has('voice')?'CAST · US · UK · IN · 中':'双导师 · 五轨'
 $('tip').textContent=(custom?(pair?'已指定两位导师。':'自动配对，示意人物可替换。'):'开启导师席位会同时装配科学家包。')+' 当前选择'+(seat?'复核。':'主讲。')
 ;['host','guest'].forEach((id,i)=>{$(id).textContent=(i?'复核  /  ':'主讲  /  ')+(custom?people[chosen[i]]:stock[i]).name[1];$(id).setAttribute('aria-pressed',seat===i)})
 document.querySelectorAll('.portrait').forEach(n=>{
  const i=custom?chosen.indexOf(n.dataset.key):-1
  n.setAttribute('aria-pressed',i!==-1);n.lastChild.textContent=i===-1?'':i?'复核':'主讲';n.lastChild.hidden=i<0
 })
 const wireA='M85 159H229V94H578',wireB='M85 159H229V224H578'
 $('wires').innerHTML=[wireA,wireB].map((d,i)=>'<path stroke="#092f29" fill="none" stroke-width="12" d="'+d+'"/><path id="signal'+i+'" stroke="'+(i?'#8dddcd':'#ffcd73')+'" fill="none" stroke-linejoin="round" stroke-width="5" d="'+d+'"/>').join('')
 $('blocks').innerHTML=nodes.map(([x,y,r,t],i)=>{
  const c=i===3||i===5?'#aee8db':'#ffe09c'
  const path=i===1?'<circle r="13" fill="#f2bf6b" stroke="#153e36" stroke-width="4"/><circle r="5" fill="#fff8dc"/>':'<rect x="'+(-r)+'" y="-26" width="'+2*r+'" height="55" rx="8" fill="#071e19"/><rect x="'+(-r)+'" y="-30" width="'+2*r+'" height="55" rx="8" fill="'+(i<2?'#266552':i>3?'#193332':i===2?'#725332':'#265d67')+'" stroke="'+c+'" stroke-width="2"/><rect x="'+(-r+10)+'" y="-35" width="'+(2*r-20)+'" height="7" fill="url(#pads)"/>'
  return '<g transform="translate('+x+' '+y+')">'+path+'<text x="0" y="'+(i===1?34:4)+'" text-anchor="middle" fill="'+c+'" font-family="mono" font-weight="bold" font-size="'+(i===1?15:19)+'">'+t+(i===2?'  '+(8+a)+' ps':i===3?'  12 ps':'')+'</text></g>'
 }).join('')
 tick()
}
function tick(){
 const a=Number($('tune').value),motion=picked.has('cinema')?$('motion').value:'quiet'
 $('runner').innerHTML=[8+a,12].map((t,i)=>{
  const s=$('signal'+i),time=elapsed%3200,dist=time<365?time*144/365:144+(s.getTotalLength()-144)*Math.min(1,(time-365)/(t*140)),xy=s.getPointAtLength(dist)
  return '<g transform="translate('+xy.x+' '+xy.y+')"><circle r="'+(motion==='quiet'?6:17)+'" fill="url(#f)"/><circle r="4" fill="#fff9d4"/></g>'
 }).join('')+(motion==='quiet'?'':'<path d="M'+(30+elapsed%3400/3400*597)+' 40v236" stroke="#f6fdbb" opacity=".24" stroke-width="'+(motion==='atlas'?8:2)+'"/>')
}
function loop(now){if(now-last>=30){if(playing&&!document.hidden){elapsed+=Math.min(80,now-last);tick()}last=now}requestAnimationFrame(loop)}
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([config()],{type:'application/json'}))
 a.download='studio.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
}
const detail=$('detail')
$('close').onclick=()=>detail.close()
$('advanced').onclick=()=>{detail.querySelector('article').innerHTML='<h2>当前装配</h2><p>将配置保存在项目根目录，与 input 文件夹并列。</p><pre></pre>';detail.querySelector('pre').textContent=config();detail.showModal()}
$('help').onclick=()=>{detail.querySelector('article').innerHTML='<h2>从一道题开始</h2><p>准备 input/README.md，写清算法、给定数据、规则和单位。把下载的 studio.json 放在 input 同级。</p><p>在 Studio 根目录检查依赖，再创建只含所选资料的新工作区。</p><pre>python -B studio.py doctor\npython -B studio.py workspace input my-course --config studio.json</pre><p>在新工作区交给智能体以下任务。</p><pre>仅使用 tool/skills/silicon-course-kit/SKILL.md，根据 input/README.md 快速、低成本制作完整双语互动课，本地实测并交付。</pre><p>已写好课程源文件时，回到 Studio 根目录即可构建。</p><pre>python -B studio.py build my-course my-course/run</pre>';detail.showModal()}
update();requestAnimationFrame(loop)
