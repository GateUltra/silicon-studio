'use strict'
// All geometry and grading stays in the original lesson. Coordinates are converted
// through the SVG's screen CTM, which includes the map transform.
window.Handset=(()=>{
 const html=document.documentElement
 const narrow=matchMedia('(max-width:980px)')
 const landscape=matchMedia('(orientation:landscape) and (max-height:550px) and (min-width:480px) and (max-width:1180px)')
 const field=by('field'),surface=field.querySelector('.surface'),tray=by('workTray')
 const tools=by('tools'),map=by('mapTools'),drawer=by('courseDrawer')
 const browse=by('browse'),fold=by('foldTray')
 const guide=document.createElement('button')
 guide.id='quickGuide'
 browse.before(guide)
 const checksHome=document.createComment('checks')
 by('liveChecks').before(checksHome)
 const enabled=()=>narrow.matches||landscape.matches
 let wide=landscape.matches,focus=wide,folded=false,pan=false,quiet=false
 let scale=1,offsetX=0,offsetY=0,gesture=null,section=0
 const pointers=new Map()
 const icon=(path)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="${path}"/></svg>`
 const pane=icon('M3 5h18v14H3zM14 5v14M7 10l2 2-2 2')
 const zoom=icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6M7 10h6M10 7v6')
 const hand=icon('M12 2v20m-3-17 3-3 3 3m-6 14 3 3 3-3M2 12h20M5 9l-3 3 3 3m14-6 3 3-3 3')
 const collapse=icon('M5 9l7 7 7-7')
 const mobileTask=()=>enabled()&&task&&!task.lobby&&!task.briefing&&!ended
 function localize(){
  label('browse',I('chapters'),T('Course menu','课程菜单'))
  by('drawerName').textContent=T('Course menu','课程菜单')
  label('closeDrawer',I('close'),T('Close menu','关闭菜单'))
  label('revealUI',I('chapters'),T('Show controls','显示控件'))
  label('shrinkMap',icon('M5 12h14'),T('Zoom out','缩小画布'))
  label('growMap',zoom,T('Zoom in','放大画布'))
  mapLabels()
 }
 function mapLabels(){
  const pct=Math.round(scale*100)+'%'
  label('fitMap',pct,T('Reset zoom','还原画布')+' · '+pct)
  by('shrinkMap').disabled=scale<=1
  by('growMap').disabled=scale>=4
  const btn=by('moveMap')
  btn.setAttribute('aria-pressed',String(pan))
  const rail=wide&&focus&&innerWidth>=605&&innerHeight>=306
  label('moveMap',hand+'<span>'+(pan?T('Edit',rail?'编辑':'恢复操作'):T('Pan','平移'))+'</span>',
   pan?T('Return to editing','恢复操作'):T('Pan the board with one finger','单指平移画布'))
  fold.setAttribute('aria-expanded',String(!folded))
  const word=folded?T('Tools',rail?'展开':'展开操作'):T('Hide',rail?'收起':'收起操作')
  label('foldTray',(wide?pane:collapse)+'<span>'+word+'</span>',folded?T('Show tools','展开操作'):T('Hide tools','收起操作'))
 }
 // Move the actual chapters, controls, and notes into a dialog. Never duplicate
 // fields, listeners, or ids, and put everything back on dismissal.
 const placements=[$('.languages'),$('.intro .toggle'),$('aside')].map(node=>{
  const place=document.createComment('drawer placeholder')
  node.before(place)
  return {place,node}
 })
 function openDrawer(){
  if(drawer.open)return
  placements.forEach(({node},i)=>{
   node.inert=false
   ;(i===2?by('drawerBody'):by('drawerPrefs')).append(node)
  })
  by('menu').hidden=true
  drawer.showModal()
  drawer.scrollTop=0
 }
 drawer.onclose=()=>{
  placements.forEach(({place,node})=>{place.after(node);node.inert=focus})
  if(focus)browse.focus({preventScroll:true})
 }
 browse.onclick=openDrawer
 by('closeDrawer').onclick=()=>drawer.close()
 drawer.addEventListener('click',e=>{
  const a=e.target.closest('button')?.dataset.action||''
  if(/^(go|job|sentence|level|practice|challenge|return|reset|hint|cmd:)/.test(a))drawer.close()
 })
 function dim(value){
  quiet=!!value&&focus&&wide&&!task&&!ended
  player.classList.toggle('quiet',quiet)
  by('revealUI').hidden=!quiet
  if(quiet)by('menu').hidden=true
 }
 by('revealUI').onclick=()=>dim(false)
 surface.addEventListener('click',e=>{
  if(focus&&wide&&!task&&!ended&&!e.target.closest('[data-grip]'))dim(!quiet)
 })
 function screen(value){
  focus=!!value&&enabled()
  if(drawer.open)drawer.close()
  html.classList.toggle('immersive',focus&&wide)
  html.classList.toggle('tallFocus',focus&&!wide)
  for(const {node} of placements)node.inert=focus&&!drawer.open
  $('header').inert=$('.intro').inert=$('footer').inert=focus
  dim(false)
  browse.hidden=!focus
  by('menu').hidden=true
  localize()
  head()
  sizeStage()
 }
 function rotate(){
  const changed=wide!==landscape.matches
  wide=landscape.matches
  if(enabled()&&player.classList.contains('max'))player.classList.remove('max')
  if(changed||!enabled())setFold(false)
  screen(changed?wide:focus)
 }
 function setFold(value){
  folded=!!value
  player.classList.toggle('folded',folded)
  mapLabels()
 }
 fold.onclick=()=>{
  setFold(!folded)
  if(wide&&focus)sizeStage()
 }
 function escape(){
  if(quiet){dim(false);return true}
  if(focus){screen(false);return true}
  return false
 }
 function sync(){
  const active=mobileTask()
  if(task||ended)dim(false)
  if(!active||task.won||locked)setFold(false)
  map.hidden=!active||task.won
  delete tools.dataset.pad
  player.classList.toggle('bench',!!active)
  player.classList.toggle('signed',!!active&&!!task.won)
  const checks=by('liveChecks')
  const placeChecks=active&&task.advanced&&wide&&focus&&innerWidth>=625&&!folded
  if(placeChecks&&checks.parentNode===tray)by('listen').after(checks)
  if(!placeChecks&&checks.parentNode!==tray)checksHome.after(checks)
  if(active){

   const hint=by('compass').querySelector('.coachMore')
   const deep=hint&&!by('compass').hidden
   const hide=deep&&hint.getAttribute('aria-pressed')==='true'
   guide.dataset.action=deep?'detail':'hint'
   label('quickGuide',I(hide?'close':'hint',16)+T(hide?'Hide':'Hint',hide?'收起':'提示'),
     deep?hint.textContent:T('Mentor hint','导师提示'))
   guide.classList.toggle('guideOpen',!!hide)
   if(task.won)tray.scrollTop=0
   mapLabels()
  }
  if(enabled()&&task&&task.won)scaleAt(1)
 }
 function resetBoard(){
  pointers.clear()
  gesture=null
  pan=false
  section=0
  tray.scrollTop=0
  setFold(false)
  scaleAt(1)
  dim(false)
 }
 function tabs(first,second){
  const switcher=document.createElement('div')
  switcher.className='padTabs'
  switcher.innerHTML=[first,second].map((text,i)=>`<button data-pad="${i}" aria-pressed="${section===i}">${text}</button>`).join('')
  tools.prepend(switcher)
  tools.dataset.pad=section
 }
 function switchPad(n){
  section=n
  tools.dataset.pad=n
  tools.querySelectorAll('[data-pad]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.pad===n)))
  if(wide&&focus)tray.scrollTop=Math.max(0,tools.getBoundingClientRect().top-tray.getBoundingClientRect().top+tray.scrollTop)
 }
 function record(){/* Only marker exercises have a report. */}
 function beforeAction(){}

 document.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn||!enabled())return
  const {pad:tab,lab,action}=btn.dataset
  if(tab!==undefined)switchPad(+tab)
  if(lab||action==='detail'||action==='hint'||action?.startsWith('cmd:')){
   if(folded){setFold(false);if(focus&&wide)sizeStage()}
   if(action==='detail'||action==='hint'||lab?.startsWith('locate:')||lab==='check')tray.scrollTop=0
   beforeAction(lab||action)
  }
  if(action&&/^(go|sentence|job|level|practice|challenge|return|replay|launch|victory)/.test(action)){
   requestAnimationFrame(()=>{if(!focus&&enabled())player.scrollIntoView({block:'start'})})
  }
 },true)

 // The transform lives outside the animated SVG contents. A redraw after a
 // selection, a hint, or a frame change does not reset magnification.
 function applyTransform(s,x,y){
  const w=surface.clientWidth,h=surface.clientHeight
  scale=bound(s,1,4)
  offsetX=bound(x,w*(1-scale),0)
  offsetY=bound(y,h*(1-scale),0)
  if(scale===1){pan=false;offsetX=offsetY=0}
  view.style.transform=scale===1?'':`translate(${offsetX}px,${offsetY}px) scale(${scale})`
  surface.classList.toggle('panning',pan)
  mapLabels()
 }
 function scaleAt(s,x=surface.clientWidth/2,y=surface.clientHeight/2){
  const r=bound(s,1,4)/scale
  applyTransform(s,x-(x-offsetX)*r,y-(y-offsetY)*r)
 }
 by('growMap').onclick=()=>scaleAt(scale+.5)
 by('shrinkMap').onclick=()=>scaleAt(scale-.5)
 by('fitMap').onclick=()=>scaleAt(1)
 by('moveMap').onclick=()=>{
  if(scale===1)scaleAt(2)
  pan=!pan
  applyTransform(scale,offsetX,offsetY)
 }
 function position(e){
  const b=surface.getBoundingClientRect()
  return {x:e.clientX-b.left,y:e.clientY-b.top}
 }
 function pair(){
  const [p,q]=pointers.values()
  return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,span:Math.max(1,Math.hypot(p.x-q.x,p.y-q.y))}
 }
 function anchor(p){
  return {...p,s:scale,u:(p.x-offsetX)/scale,v:(p.y-offsetY)/scale}
 }
 function take(e){
  e.stopImmediatePropagation()
  if(e.cancelable)e.preventDefault()
 }
 function down(e){
  if(!mobileTask()||task.won||locked||e.button!==0)return
  const p=position(e)
  pointers.set(e.pointerId,p)
  view.setPointerCapture(e.pointerId)
  if(pointers.size>=2){
   take(e)
   if(drag)cancelDrag()
   gesture=anchor(pair())
   return
  }
  const target=e.target.closest('[data-act]')?.dataset.act
  if(pan||scale>1&&!target&&!e.target.closest('[data-grip]')){
   take(e)
   gesture=anchor(p)
  }else if(target){
   // Wait for release before selecting. A second contact may start a pinch.
   take(e)
   gesture={...anchor(p),target}
  }
 }
 function move(e){
  if(!pointers.has(e.pointerId))return
  const p=position(e)
  pointers.set(e.pointerId,p)
  if(!gesture)return
  take(e)
  const g=gesture
  if(g.target){
   if(Math.hypot(p.x-g.x,p.y-g.y)<9)return
   delete g.target
  }
  const q=pointers.size>1?pair():p
  const s=q.span&&g.span?bound(g.s*q.span/g.span,1,4):g.s
  applyTransform(s,q.x-g.u*s,q.y-g.v*s)
 }
 function up(e){
  if(!pointers.delete(e.pointerId))return
  if(!gesture)return
  take(e)
  const last=gesture
  gesture=pointers.size?anchor(pointers.size>1?pair():pointers.values().next().value):null
  if(last.target&&e.type==='pointerup'){
   const p=position(e)
   if(Math.hypot(p.x-last.x,p.y-last.y)<10){
    const pt=point(e)
    if(folded){setFold(false);if(focus&&wide)sizeStage()}
    beforeAction(last.target);act(last.target,pt)
   }
  }
 }
 for(const [type,fn] of Object.entries({pointerdown:down,pointermove:move,pointerup:up,pointercancel:up})){
  view.addEventListener(type,fn,{capture:true,passive:false})
 }
 let oldWidth=0,oldHeight=0
 new ResizeObserver(()=>{
  const w=surface.clientWidth,h=surface.clientHeight
  if(!w||!h)return
  if(scale>1&&oldWidth&&oldHeight)applyTransform(scale,offsetX*w/oldWidth,offsetY*h/oldHeight)
  oldWidth=w;oldHeight=h
 }).observe(surface)
 for(const media of [landscape,narrow])media.addEventListener('change',rotate)
 return {get enabled(){return enabled()},get immersive(){return wide&&focus},get focused(){return focus},
  toggleScreen(){if(!enabled()||document.fullscreenElement)return false;screen(!focus);return true},
  escape,resetBoard,sync,localize,rotate,record}
})()
window.Handset.rotate()
